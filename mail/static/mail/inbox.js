document.addEventListener('DOMContentLoaded', function() {

  // Use buttons to toggle between views
  document.querySelector('#inbox').addEventListener('click', () => load_mailbox('inbox'));
  document.querySelector('#sent').addEventListener('click', () => load_mailbox('sent'));
  document.querySelector('#archived').addEventListener('click', () => load_mailbox('archive'));
  document.querySelector('#compose').addEventListener('click', compose_email);
  document.querySelector('#compose-form').addEventListener('submit', send_email);

  // By default, load the inbox
  load_mailbox('inbox');
});

function send_email(event) {
  event.preventDefault();
  
  const recipients = document.querySelector('#compose-recipients').value;
  const subject = document.querySelector('#compose-subject').value;
  const body = document.querySelector('#compose-body').value;

  fetch('/emails', {
    method: 'POST',
    body: JSON.stringify({
      recipients: recipients,
      subject: subject,
      body: body
    })
  })
  .then(response => response.json())
  .then(result => {
      if (result.error) {
        show_message(result.error, 'danger');
      } else {
        show_message('Email sent successfully!', 'success');
        load_mailbox('sent');
      }
  });
}

function compose_email() {

  // Show compose view and hide other views
  document.querySelector('#emails-view').style.display = 'none';
  document.querySelector('#compose-view').style.display = 'block';
  document.querySelector('#email-view').style.display = 'none';

  // Clear out composition fields
  document.querySelector('#compose-recipients').value = '';
  document.querySelector('#compose-subject').value = '';
  document.querySelector('#compose-body').value = '';
}

function load_mailbox(mailbox) {
  
  // Show the mailbox and hide other views
  document.querySelector('#emails-view').style.display = 'block';
  document.querySelector('#compose-view').style.display = 'none';
  document.querySelector('#email-view').style.display = 'none';

  // Show the mailbox name
  document.querySelector('#emails-view').innerHTML = `<h3>${mailbox.charAt(0).toUpperCase() + mailbox.slice(1)}</h3>`;

  fetch(`/emails/${mailbox}`)
  .then(response => response.json())
  .then(emails => {
    if (emails.error) {
      show_message(emails.error, 'danger');
      return;
    }
    emails.forEach(email => {
      const emailDiv = document.createElement('div');
      emailDiv.className = `email-item ${email.read ? 'read' : 'unread'}`;
      let displayUser;
      if (mailbox === 'sent') {
        displayUser = `To: ${email.recipients.join(', ')}`;
      } else {
        displayUser = email.sender;
      }

      emailDiv.innerHTML = `
        <span class="sender">${displayUser}</span>
        <span class="subject">${email.subject}</span>
        <span class="timestamp">${email.timestamp}</span>
      `;
      emailDiv.addEventListener('click', () => view_email(email.id, mailbox));
      document.querySelector('#emails-view').append(emailDiv);
    });
  });
}

function view_email(email_id, mailbox) {
  fetch(`/emails/${email_id}`)
  .then(response => response.json())
  .then(email => {
    if (email.error) {
      show_message(email.error, 'danger');
      return;
    }

    // Mark email as read
    if (!email.read) {
        fetch(`/emails/${email_id}`, {
        method: 'PUT',
        body: JSON.stringify({
            read: true
        })
        });
    }

    // Show the email view and hide other views
    document.querySelector('#emails-view').style.display = 'none';
    document.querySelector('#compose-view').style.display = 'none';
    document.querySelector('#email-view').style.display = 'block';

    // Fill in email details
    document.querySelector('#email-subject').textContent = email.subject;
    document.querySelector('#email-sender').textContent = email.sender;
    document.querySelector('#email-recipients').textContent = email.recipients.join(', ');
    document.querySelector('#email-timestamp').textContent = email.timestamp;
    document.querySelector('#email-body').innerHTML = email.body.replace(/\n/g, '<br>');

    // Setup buttons
    const archiveBtn = document.querySelector('#archive-button');
    const replyBtn = document.querySelector('#reply-button');

    // Configure archive button
    if (mailbox === 'sent') {
        archiveBtn.style.display = 'none';
    } else {
        archiveBtn.style.display = 'inline-block';
        archiveBtn.textContent = email.archived ? 'Unarchive' : 'Archive';
        archiveBtn.style.backgroundColor = '#6c757d';
        archiveBtn.style.color = 'white';
        archiveBtn.onclick = () => toggle_archive(email.id, email.archived);
    }

    // Setup reply button
    replyBtn.onclick = () => reply(email);

  });
}

function show_message(message, type) {
  const messageView = document.querySelector('#message-view');
  messageView.className = `alert alert-${type}`;
  messageView.innerHTML = message;
  messageView.style.display = 'block';

  setTimeout(() => {
    messageView.style.display = 'none';
  }, 3000);
}

function toggle_archive(email_id, is_archived) {
  fetch(`/emails/${email_id}`, {
    method: 'PUT',
    body: JSON.stringify({
        archived: !is_archived
    })
  })
  .then(() => load_mailbox('inbox'))
}

function reply(email) {
  compose_email();

  document.querySelector('#compose-recipients').value = email.sender;
  let subject = email.subject;
  if (subject.split(' ', 1)[0] != "Re:") {
    subject = "Re: " + subject;
  }
  document.querySelector('#compose-subject').value = subject;
  document.querySelector('#compose-body').value = `On ${email.timestamp} ${email.sender} wrote:\n${email.body}\n`;
}

function delete_email(email_id) {
    fetch(`/emails/${email_id}`, {
        method: 'DELETE'
    })
    .then(() => load_mailbox('inbox'))
}