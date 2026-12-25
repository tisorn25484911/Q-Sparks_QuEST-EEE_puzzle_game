/** The line to a database is encrypted as soon as it leaves this computer. An address may ask for more than that, and never for less. */
export const line = url => (/@(127\.0\.0\.1|localhost|\[::1\])[:/]/.test(url) || /[?&]sslmode=(require|verify-ca|verify-full)\b/.test(url) ? {} : { ssl: 'require' });
