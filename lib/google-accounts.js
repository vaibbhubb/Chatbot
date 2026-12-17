import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { pool } from './db';

let ready;
function ensureTable() {
  if (!ready) {
    ready = pool.query('SELECT google_sub FROM user_google_identities LIMIT 0').catch((error) => {
      if (error.code !== 'ER_NO_SUCH_TABLE') throw error;
      return pool.query(`
      CREATE TABLE IF NOT EXISTS user_google_identities (
        google_sub VARBINARY(255) NOT NULL PRIMARY KEY,
        user_id BIGINT UNSIGNED NOT NULL UNIQUE
      )
      `);
    }).catch((error) => {
      ready = null;
      throw error;
    });
  }
  return ready;
}

class AccountConflict extends Error {
  constructor(reason) {
    super(reason);
    this.reason = reason;
  }
}

export async function resolveGoogleAccount(identity, linkUserId) {
  await ensureTable();
  for (let attempt = 0; attempt < 3; attempt++) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [[linked]] = await connection.execute(
        'SELECT u.id, u.username FROM user_google_identities g JOIN users u ON u.id = g.user_id WHERE g.google_sub = ?',
        [identity.subject],
      );

      let user = linked;
      if (user) {
        if (linkUserId !== null && String(user.id) !== String(linkUserId)) throw new AccountConflict('link_conflict');
      } else if (linkUserId !== null) {
        const [[current]] = await connection.execute('SELECT id, username, email FROM users WHERE id = ?', [linkUserId]);
        if (!current || current.email.trim().toLowerCase() !== identity.email) throw new AccountConflict('link_email');
        const [[other]] = await connection.execute('SELECT 1 FROM user_google_identities WHERE user_id = ?', [linkUserId]);
        if (other) throw new AccountConflict('link_conflict');
        user = current;
      } else {
        const [[existing]] = await connection.execute('SELECT id FROM users WHERE email = ? LIMIT 1', [identity.email]);
        if (existing) throw new AccountConflict('existing');
        if (!identity.authoritativeEmail) throw new AccountConflict('verify_email');

        const username = 'user_' + randomBytes(7).toString('hex');
        // Preserve the existing NOT NULL bcrypt column, without assigning a usable password.
        const passwordHash = await bcrypt.hash(randomBytes(32).toString('base64url'), 10);
        const [created] = await connection.execute(
          'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
          [username, identity.email, passwordHash],
        );
        user = { id: created.insertId, username };
      }

      if (!linked) {
        await connection.execute('INSERT INTO user_google_identities (google_sub, user_id) VALUES (?, ?)', [identity.subject, user.id]);
      }
      await connection.commit();
      return { user: { id: user.id, username: user.username } };
    } catch (error) {
      await connection.rollback();
      if (error instanceof AccountConflict) return { reason: error.reason };
      const retryable = ['ER_DUP_ENTRY', 'ER_LOCK_DEADLOCK', 'ER_LOCK_WAIT_TIMEOUT'].includes(error.code) || error.errno === 9007;
      if (attempt === 2 || !retryable) throw error;
    } finally {
      connection.release();
    }
  }
}
