const mobileToggle = document.getElementById('mobileToggle');
const navLinks = document.getElementById('navLinks');
const contactForm = document.getElementById('contactForm');
const contactMsg = document.getElementById('contactMsg');

if (mobileToggle) {
  mobileToggle.addEventListener('click', () => navLinks.classList.toggle('open'));
}

function showMsg(text, type) {
  contactMsg.textContent = text;
  contactMsg.className = `auth-msg ${type}`;
}

contactForm.addEventListener('submit', async e => {
  e.preventDefault();
  const payload = {
    name: document.getElementById('cName').value.trim(),
    phone: document.getElementById('cPhone').value.trim(),
    email: document.getElementById('cEmail').value.trim(),
    subject: document.getElementById('cSubject').value,
    message: document.getElementById('cMessage').value.trim()
  };

  try {
    const res = await apiFetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not send message.');

    contactForm.reset();
    showMsg(`Thank you! Your message has been received (Ticket: ${data.ticket.id}). We will contact you shortly.`, 'success');
  } catch (err) {
    showMsg(err.message, 'error');
  }
});
