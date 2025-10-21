// Mobil menyu boshqaruvi
document.addEventListener('DOMContentLoaded', function () {
  const menuToggle = document.querySelector('.menu-toggle');
  const navLinks = document.querySelector('.nav-links');

  if (menuToggle) {
    menuToggle.addEventListener('click', function() {
      navLinks.classList.toggle('active');
    });
  }

  // Navigatsiya havolalari uchun silliq skroll
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
      const targetId = this.getAttribute('href');
      if(!targetId || targetId === '#') return;
      const targetElement = document.querySelector(targetId);
      if (targetElement) {
        e.preventDefault();
        const offset = 80; // header balansi
        const top = targetElement.getBoundingClientRect().top + window.pageYOffset - offset;
        window.scrollTo({ top, behavior: 'smooth' });

        // Mobil menyu ochiq bo'lsa yopish
        navLinks.classList.remove('active');
      }
    });
  });

  // Ro'yxatdan o'tish formasi
  const registrationForm = document.getElementById('registrationForm');
  if (registrationForm) {
    registrationForm.addEventListener('submit', function(e) {
      e.preventDefault();
      // oddiy frontend tekshiruv
      const name = this.querySelector('input[type="text"]').value.trim();
      const phone = this.querySelector('input[type="tel"]').value.trim();
      const course = this.querySelector('select').value;

      if (!name || !phone || !course) {
        alert('Iltimos, barcha maydonlarni to\'ldiring.');
        return;
      }

      // Bu yerda siz AJAX orqali serverga yuborishingiz mumkin.
      alert('Arizangiz muvaffaqiyatli qabul qilindi! Tez orada siz bilan bog\'lanamiz.');
      this.reset();
    });
  }

  // O'qituvchilar kartalariga hover effekti (touch qurilmalarda faqat CSS bilan ishlash mumkin)
  document.querySelectorAll('.teacher-card').forEach(card => {
    card.addEventListener('mouseenter', function() {
      this.style.transform = 'translateY(-10px)';
    });
    card.addEventListener('mouseleave', function() {
      this.style.transform = 'translateY(0)';
    });
  });
});
// replace the registration form submit handler with this (or merge)
const registrationForm = document.getElementById('registrationForm');
if (registrationForm) {
  registrationForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    const name = this.querySelector('input[type="text"]').value.trim();
    const phone = this.querySelector('input[type="tel"]').value.trim();
    const course = this.querySelector('select').value;
    const message = this.querySelector('textarea') ? this.querySelector('textarea').value.trim() : '';

    if (!name || !phone || !course) {
      alert('Iltimos, barcha maydonlarni to\'ldiring.');
      return;
    }

    try {
      const resp = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, course, message })
      });
      const data = await resp.json();
      if (!resp.ok) {
        console.error(data);
        alert('Xatolik: ' + (data.errors ? data.errors.map(e => e.msg).join(', ') : (data.error || 'Server xatosi')));
        return;
      }
      alert('Arizangiz qabul qilindi. Rahmat!');
      this.reset();
    } catch (err) {
      console.error(err);
      alert('Tarmoq xatosi. Iltimos qayta urinib ko\'ring.');
    }
  });
}
