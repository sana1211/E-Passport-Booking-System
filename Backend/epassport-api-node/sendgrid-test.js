// G:\GSS group project\Backend\epassport-api-node\sendgrid-test.js

import 'dotenv/config';
import sgMail from '@sendgrid/mail';

if (!process.env.SENDGRID_API_KEY?.startsWith('SG.')) {
  throw new Error('Bad SENDGRID_API_KEY (missing SG.)');
}
sgMail.setApiKey(process.env.SENDGRID_API_KEY);

const msg = {
  to: 'yourtest@example.com',
  from: 'sankalpasugathsiri64@gmail.com', // must be verified
  subject: 'SendGrid Test Email',
  text: 'It works!',
};

sgMail
  .send(msg)
  .then(() => console.log('✅ Email sent successfully'))
  .catch((err) => console.error('❌ SendGrid error:', err));
