
//  All application logic, state, and UI interactions

let loggedIn       = false;
let isPro          = false;
let selectedDoctor = null;
let selectedDate   = '';
let selectedTime   = '';
let selectedTypeData = null;
let voiceActive    = false;
let voiceMsgInterval = null;

const currentUser = {
  name:     'harsh kumar',
  email:    'harvii941@gmail.com',
  initials: 'HK'
};

const doctors = [
  { name: 'Dr. Sarah Chen', spec: 'Orthodontics'       },
  { name: 'Dr. Marcus Lee', spec: 'General Dentistry'  },
  { name: 'Dr. Priya Patel', spec: 'Cosmetic Dentistry'}
];

// Simulate pre-booked slots so the UI disables them
const bookedSlots = ['09:30', '11:00', '14:30'];



/**
 * Navigate to a named page.
 * Pages that require auth redirect to sign-in if the user is logged out.
 */
function goTo(page) {
  const authPages = ['dashboard', 'appointments', 'voice', 'admin', 'pro'];

  if (authPages.includes(page) && !loggedIn) {
    signIn();
    return;
  }

  // Hide all views and deactivate nav links
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));

  // Activate the correct view
  const viewMap = {
    landing:      'v-landing',
    dashboard:    'v-dashboard',
    appointments: 'v-appointments',
    voice:        'v-voice',
    admin:        'v-admin',
    pro:          'v-pro'
  };
  const viewId = viewMap[page] || 'v-landing';
  document.getElementById(viewId).classList.add('active');

  // Highlight the matching nav link
  const navMap = {
    dashboard:    'nl-dashboard',
    appointments: 'nl-appointments',
    voice:        'nl-voice',
    admin:        'nl-admin'
  };
  if (navMap[page]) {
    document.getElementById(navMap[page])?.classList.add('active');
  }

  window.scrollTo(0, 0);

  // Initialise date picker every time the appointments page is opened
  if (page === 'appointments') initDates();
}



function signIn() {
  loggedIn = true;
  isPro    = false;
  _showAuthUI();
  showToast('Welcome back, Jamie! 👋', 'success');
  goTo('dashboard');
}

function signUp() {
  loggedIn = true;
  isPro    = false;
  _showAuthUI();
  showToast('Account created! Welcome to DentWise 🦷', 'success');
  goTo('dashboard');
}

function signOut() {
  loggedIn = false;
  isPro    = false;

  // Restore guest nav state
  document.getElementById('nav-auth-btns').style.display = 'flex';
  document.getElementById('nav-user').style.display      = 'none';

  ['nl-dashboard', 'nl-appointments', 'nl-voice', 'nl-admin'].forEach(id => {
    document.getElementById(id).style.display = 'none';
  });

  stopVoice();
  goTo('landing');
  showToast('Signed out successfully', 'success');
}

/** Switch navbar from guest state to logged-in state. */
function _showAuthUI() {
  document.getElementById('nav-auth-btns').style.display = 'none';

  const navUser = document.getElementById('nav-user');
  navUser.style.display = 'flex';

  document.getElementById('nav-username').textContent = currentUser.name.split(' ')[0];
  document.getElementById('nav-avatar').textContent   = currentUser.initials;

  ['nl-dashboard', 'nl-appointments', 'nl-voice', 'nl-admin'].forEach(id => {
    document.getElementById(id).style.display = '';
  });

  document.getElementById('dash-name').textContent = currentUser.name.split(' ')[0];
}



/**
 * Build the date-picker row using the next 5 working days.
 * Called every time the appointments view is opened.
 */
function initDates() {
  const container = document.getElementById('date-buttons');
  container.innerHTML = '';

  const dayNames   = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  const base = new Date();
  base.setDate(base.getDate() + 1); // start from tomorrow

  for (let i = 0; i < 5; i++) {
    const d = new Date(base);
    d.setDate(d.getDate() + i);

    const dayLabel = dayNames[d.getDay() - 1] || dayNames[0];

    const btn = document.createElement('button');
    btn.className   = 'date-btn';
    btn.textContent = `${dayLabel} ${d.getDate()} ${monthNames[d.getMonth()]}`;

    btn.onclick = () => {
      document.querySelectorAll('.date-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');

      selectedDate = [
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, '0'),
        String(d.getDate()).padStart(2, '0')
      ].join('-');

      initTimes();
      checkStep2();
    };

    container.appendChild(btn);
  }

  initTimes();
}

/**
 * Build the time-slot grid.
 * Grey-out any slots that are already booked.
 */
function initTimes() {
  const slots     = ['09:00','09:30','10:00','10:30','11:00','11:30',
                     '14:00','14:30','15:00','15:30','16:00','16:30'];
  const container = document.getElementById('time-buttons');
  container.innerHTML = '';

  slots.forEach(t => {
    const isBooked = bookedSlots.includes(t);

    const btn = document.createElement('button');
    btn.className   = 'time-btn' + (isBooked ? ' booked' : '');
    btn.textContent = t;

    if (!isBooked) {
      btn.onclick = () => {
        document.querySelectorAll('.time-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        selectedTime = t;
        checkStep2();
      };
    }

    container.appendChild(btn);
  });
}

/** Step 1 — select a doctor from the cards. */
function selectDoctor(idx, el) {
  document.querySelectorAll('.doctor-card').forEach(c => c.classList.remove('selected'));
  el.classList.add('selected');
  selectedDoctor = doctors[idx];

  const btn       = document.getElementById('step1-next');
  btn.disabled    = false;
  btn.style.opacity = '1';
}

/** Step 2 — select appointment type. */
function selectType(id, name, dur, price, el) {
  document.querySelectorAll('.type-card').forEach(c => c.classList.remove('selected'));
  el.classList.add('selected');
  selectedTypeData = { id, name, dur, price };
  checkStep2();
}

/** Enable the "Continue" button on step 2 only when all fields are filled. */
function checkStep2() {
  const isComplete = selectedDate && selectedTime && selectedTypeData;
  const btn        = document.getElementById('step2-next');
  btn.disabled     = !isComplete;
  btn.style.opacity = isComplete ? '1' : '0.4';
}

/**
 * Move between wizard steps.
 * Updates the progress bar and fills the review step summary.
 */
function goStep(n) {
  [1, 2, 3].forEach(i => {
    document.getElementById(`step${i}`).style.display = (i === n) ? '' : 'none';

    const circle = document.getElementById(`sc${i}`);
    const label  = document.getElementById(`sl${i}`);

    if (i < n) {
      circle.className   = 'step-circle done';
      circle.textContent = '✓';
      label.className    = 'step-label';
    } else if (i === n) {
      circle.className   = 'step-circle active';
      circle.textContent = String(i);
      label.className    = 'step-label active';
    } else {
      circle.className   = 'step-circle';
      circle.textContent = String(i);
      label.className    = 'step-label';
    }

    if (i < 3) {
      document.getElementById(`sline${i}`).className = 'step-line' + (i < n ? ' done' : '');
    }
  });

  if (n === 3) fillConfirm();

  window.scrollTo(0, 200);
}

/** Populate the review step with the selected values. */
function fillConfirm() {
  const monthNames = ['Jan','Feb','Mar','Apr','May','Jun',
                      'Jul','Aug','Sep','Oct','Nov','Dec'];
  const d = new Date(selectedDate);

  document.getElementById('cf-doctor').textContent = selectedDoctor?.name || '—';
  document.getElementById('cf-spec').textContent   = selectedDoctor?.spec || '—';
  document.getElementById('cf-date').textContent   = selectedDate
    ? `${monthNames[d.getMonth()]} ${d.getDate() + 1}, ${d.getFullYear()}`
    : '—';
  document.getElementById('cf-time').textContent   = selectedTime            || '—';
  document.getElementById('cf-type').textContent   = selectedTypeData?.name  || '—';
  document.getElementById('cf-dur').textContent    = selectedTypeData?.dur   || '—';
  document.getElementById('cf-price').textContent  = selectedTypeData?.price || '—';
}

/** Simulate submitting the booking — shows a loading state then opens the modal. */
function confirmBooking() {
  const btn     = document.getElementById('confirm-btn');
  btn.textContent = 'Booking…';
  btn.disabled    = true;

  setTimeout(() => {
    btn.textContent = 'Confirm Booking ✓';
    btn.disabled    = false;

    // Update dashboard counters
    const newTotal    = parseInt(document.getElementById('stat-total').textContent) + 1;
    const newUpcoming = parseInt(document.getElementById('stat-upcoming').textContent) + 1;
    document.getElementById('stat-total').textContent    = newTotal;
    document.getElementById('stat-upcoming').textContent = newUpcoming;
    document.getElementById('a-total').textContent       = newTotal + 2;

    // Build the modal detail block
    const monthNames = ['Jan','Feb','Mar','Apr','May','Jun',
                        'Jul','Aug','Sep','Oct','Nov','Dec'];
    const d = new Date(selectedDate);

    document.getElementById('modal-details').innerHTML = `
      <div><span style="color:var(--muted)">Doctor:</span>  <strong>${selectedDoctor?.name}</strong></div>
      <div><span style="color:var(--muted)">Date:</span>    <strong>${monthNames[d.getMonth()]} ${d.getDate() + 1}, ${d.getFullYear()}</strong></div>
      <div><span style="color:var(--muted)">Time:</span>    <strong>${selectedTime}</strong></div>
      <div><span style="color:var(--muted)">Type:</span>    <strong>${selectedTypeData?.name}</strong></div>
      <div><span style="color:var(--muted)">Email sent to:</span> <strong>${currentUser.email}</strong></div>
    `;

    document.getElementById('booking-modal').classList.add('open');

    // Reset wizard state
    selectedDoctor   = null;
    selectedDate     = '';
    selectedTime     = '';
    selectedTypeData = null;

    goStep(1);
    document.querySelectorAll('.doctor-card').forEach(c => c.classList.remove('selected'));
    const nextBtn    = document.getElementById('step1-next');
    nextBtn.disabled = true;
    nextBtn.style.opacity = '0.4';

  }, 1200);
}

function closeModal() {
  document.getElementById('booking-modal').classList.remove('open');
  showToast('Appointment booked! 📧 Confirmation email sent.', 'success');
  goTo('dashboard');
}




const rileyReplies = [
  "Hi there! I'm Riley, your dental assistant from DentWise. I can help with pricing, dental pain tips, treatment options, and oral health advice. What can I help you with today?",
  "Great question! For a regular toothache, you can try ibuprofen for temporary relief and avoid hot or cold foods on that side. However, persistent pain really needs a professional examination — I'd recommend booking an appointment.",
  "Our pricing is transparent! A Regular Checkup is $120, Teeth Cleaning $90, Emergency Visit $150, and a Consultation is $60. No hidden fees. Would you like to know more about any specific service?",
  "Brushing twice daily with fluoride toothpaste, flossing every day, and limiting sugary snacks are your best defenses. Regular checkups every 6 months catch problems early — saving you time and money!",
  "That sounds like it could be an emergency. If you're experiencing severe pain, swelling, or significant bleeding, you should seek care promptly. Would you like me to help you find an available appointment time?"
];

const userMessages = [
  'Can you tell me about pricing?',
  'What should I do about a toothache?',
  'How do I prevent cavities?',
  'I have severe jaw pain!'
];

let rileyIdx = 0;

function toggleVoice() {
  if (!voiceActive) startVoice();
  else stopVoice();
}

function startVoice() {
  voiceActive = true;
  rileyIdx    = 0;

  const orb    = document.getElementById('voice-orb');
  const status = document.getElementById('voice-status');
  const chat   = document.getElementById('voice-chat');

  orb.classList.add('active');
  orb.textContent   = '🔴';
  status.textContent = 'Connected — Riley is listening…';
  status.style.color = 'var(--green)';

  chat.classList.add('visible');
  document.getElementById('chat-msgs').innerHTML = '';

  // Riley's greeting
  addMsg('riley', rileyReplies[rileyIdx++]);

  // Simulate a back-and-forth conversation
  voiceMsgInterval = setInterval(() => {
    if (rileyIdx < rileyReplies.length) {
      addMsg('user', userMessages[rileyIdx - 1] || 'Tell me more…');
      setTimeout(() => addMsg('riley', rileyReplies[rileyIdx++]), 800);
    } else {
      clearInterval(voiceMsgInterval);
    }
  }, 4000);
}

function stopVoice() {
  voiceActive = false;
  clearInterval(voiceMsgInterval);

  const orb    = document.getElementById('voice-orb');
  const status = document.getElementById('voice-status');

  orb.classList.remove('active');
  orb.textContent   = '🎙️';
  status.textContent = 'Click the microphone to start a conversation';
  status.style.color = 'var(--muted)';

  document.getElementById('voice-chat').classList.remove('visible');
}

/** Append a message bubble to the chat window. */
function addMsg(sender, text) {
  const msgs = document.getElementById('chat-msgs');
  const div  = document.createElement('div');
  div.className = `msg ${sender}`;
  div.innerHTML = `
    <div class="msg-sender">${sender === 'riley' ? 'Riley 🦷' : 'You'}</div>
    ${text}
  `;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

/** Mark a confirmed appointment row as completed. */
function markComplete(btn) {
  const row        = btn.closest('tr');
  const statusCell = row.querySelector('.badge');

  statusCell.className   = 'badge completed';
  statusCell.textContent = 'Completed';

  // Replace the action button with a dash
  btn.parentElement.innerHTML = '<span style="font-size:12px; color:var(--muted2)">—</span>';

  const completed = parseInt(document.getElementById('a-completed').textContent) + 1;
  document.getElementById('a-completed').textContent = completed;

  showToast('Appointment marked as completed ✓', 'success');
}

function openAddDoctor()  { document.getElementById('add-doctor-modal').classList.add('open'); }
function closeAddDoctor() { document.getElementById('add-doctor-modal').classList.remove('open'); }

/** Save a new doctor from the form and append them to the table. */
function saveDoctor() {
  const name = document.getElementById('d-name').value.trim();
  const spec = document.getElementById('d-spec').value.trim();

  if (!name || !spec) {
    showToast('Please fill in all required fields', 'error');
    return;
  }

  const email  = document.getElementById('d-email').value.trim() || 'pending@dentwise.com';
  const emojis = ['👨‍⚕️', '👩‍⚕️'];
  const colors = [
    '#5b8dee,#c77dff',
    '#e78a53,#f59e0b',
    '#22c55e,#10b981'
  ];
  const colorPair = colors[Math.floor(Math.random() * colors.length)];
  const emoji     = emojis[Math.floor(Math.random() * emojis.length)];

  const row = document.createElement('tr');
  row.innerHTML = `
    <td>
      <div style="display:flex; align-items:center; gap:10px">
        <div style="width:34px;height:34px;border-radius:50%;background:linear-gradient(135deg,${colorPair});display:flex;align-items:center;justify-content:center;font-size:16px">${emoji}</div>
        <span style="font-weight:600">Dr. ${name}</span>
      </div>
    </td>
    <td style="color:var(--muted)">${spec}</td>
    <td style="color:var(--muted); font-size:12px">${email}</td>
    <td><span class="status-dot active"></span><span style="font-size:12px; color:var(--green)">Active</span></td>
    <td><button class="btn-sm ghost" onclick="editDoctor('${name}')">Edit</button></td>
  `;

  document.getElementById('doctors-tbody').appendChild(row);

  closeAddDoctor();

  // Clear form fields
  ['d-name', 'd-email', 'd-phone', 'd-spec'].forEach(id => {
    document.getElementById(id).value = '';
  });

  showToast(`Dr. ${name} added successfully! 🎉`, 'success');
}

function editDoctor(name) {
  showToast(`Editing Dr. ${name}…`, 'success');
}


// ...............Notification......

/**
 * Show a toast notification.
 * @param {string} msg   - The message to display.
 * @param {'success'|'error'} type - Visual style.
 */
function showToast(msg, type = 'success') {
  const container = document.getElementById('toasts');

  const toast = document.createElement('div');
  toast.className   = `toast ${type}`;
  toast.textContent = msg;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.transition = 'opacity .3s';
    toast.style.opacity    = '0';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}