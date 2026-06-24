const screenLanding = document.getElementById('screen-landing');
const screenBooth = document.getElementById('screen-booth');
const btnStartJourney = document.getElementById('btn-start-journey');
const btnBackHome = document.getElementById('btn-back-home');

const video = document.getElementById('webcam');
const canvas = document.getElementById('canvas');
const snapBtn = document.getElementById('snap-btn');
const countdownEl = document.getElementById('countdown');
const flashOverlay = document.getElementById('flash-overlay');
const gallery = document.getElementById('gallery');
const downloadBtn = document.getElementById('download-btn');
const shareBtn = document.getElementById('share-btn');

// Controls System Configuration Hooks
const themeSelect = document.getElementById('theme-select');
const frameStyleSelect = document.getElementById('frame-style-select');
const frameCountSelect = document.getElementById('frame-count-select');

// Fine-Tuning Slider Filtering Selectors
const sliderHue = document.getElementById('slider-hue');
const hueVal = document.getElementById('hue-val');
const toggleBwFilter = document.getElementById('toggle-bw-filter');

// Tracker Nodes
const progressFill = document.getElementById('hud-progress-fill');
const hudText = document.getElementById('hud-text');

let capturedImages = [];
let activeTheme = 'bw';
let activeFrame = 'vertical';
let maxFrameLimit = 4;
let activeBlobFile = null;

// REPLACE LINES 25-30 AT THE TOP OF YOUR APP.JS WITH THIS:
const labelColors = { bw: '#ffffff', passport: '#ffffff', mail: '#4a1a1e', maroon: '#e6dac6' };
const bgColors = { bw: '#111111', passport: '#1a3a6e', mail: '#f1ebd9', maroon: '#7b1c2c' };
const frameColors = { bw: '#1a1a1a', passport: '#ffffff', mail: '#ffffff', maroon: '#4a1a1e' };
const STRIP_BRANDS_DL = { 
  bw: '✨ FLASHSNAP MONOCHROME MATRIX ✨', 
  passport: '✈️ PASSPORT DOCUMENT STANDARD ✈️', 
  mail: '📮 PHILIPPINES AIRMAIL 1954 HISTORIC POST 📮', 
  maroon: '🌹 DEEP MAROON VELVET LUXE 🌹' 
};

// ================= ANALOG SOUND GENERATION ENGINE =================
function playCameraAudioClick() {
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    
    const oscBody = audioCtx.createOscillator();
    const gainBody = audioCtx.createGain();
    oscBody.type = 'triangle';
    oscBody.frequency.setValueAtTime(160, audioCtx.currentTime);
    oscBody.frequency.exponentialRampToValueAtTime(40, audioCtx.currentTime + 0.08);
    gainBody.gain.setValueAtTime(0.6, audioCtx.currentTime);
    gainBody.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.08);
    oscBody.connect(gainBody);
    gainBody.connect(audioCtx.destination);
    
    const oscClick = audioCtx.createOscillator();
    const gainClick = audioCtx.createGain();
    oscClick.type = 'triangle';
    oscClick.frequency.setValueAtTime(1200, audioCtx.currentTime);
    gainClick.gain.setValueAtTime(0.15, audioCtx.currentTime);
    gainClick.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.03);
    oscClick.connect(gainClick);
    gainClick.connect(audioCtx.destination);
    
    oscBody.start();
    oscClick.start();
    oscBody.stop(audioCtx.currentTime + 0.08);
    oscClick.stop(audioCtx.currentTime + 0.03);
  } catch (e) {
    console.error(e);
  }
}

// ================= ROUTING VIEWS =================
btnStartJourney.addEventListener('click', () => {
  screenLanding.classList.add('hidden');
  screenLanding.classList.remove('active');
  screenBooth.classList.remove('hidden');
  screenBooth.classList.add('active');
  initWebcam();
});

btnBackHome.addEventListener('click', () => {
  screenBooth.classList.add('hidden');
  screenBooth.classList.remove('active');
  screenLanding.classList.remove('hidden');
  screenLanding.classList.add('active');
  stopWebcam();
});

// Add this right below your existing btnBackHome listener logic block:
document.querySelectorAll('.nav-route').forEach(link => {
  link.addEventListener('click', (e) => {
    // If user clicks a navbar link while inside the booth view, pop them back to landing smoothly
    if (screenBooth.classList.contains('active')) {
      screenBooth.classList.add('hidden');
      screenBooth.classList.remove('active');
      screenLanding.classList.remove('hidden');
      screenLanding.classList.add('active');
      stopWebcam();
    }
  });
});

function initWebcam() {
  navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } })
    .then(stream => { video.srcObject = stream; })
    .catch(err => {
      alert("Please toggle webcam security access parameters.");
      console.error(err);
    });
}

function stopWebcam() {
  if (video.srcObject) {
    video.srcObject.getTracks().forEach(track => track.stop());
  }
}

// ================= CHANGE SELECTION SYSTEM LISTENERS =================
themeSelect.addEventListener('change', (e) => {
  activeTheme = e.target.value.replace('-theme', '');
  updatePreviewOverlayClasses();
});

frameStyleSelect.addEventListener('change', (e) => {
  activeFrame = e.target.value;
  updatePreviewOverlayClasses();
});

frameCountSelect.addEventListener('change', (e) => {
  maxFrameLimit = parseInt(e.target.value);
  resetSessionCaptureTrackers();
});

// Fine-Tuning Multi-Filter Control Synthesizer
function applyViewfinderFilters() {
  let hueDeg = sliderHue.value;
  let filterStr = `hue-rotate(${hueDeg}deg)`;
  if (toggleBwFilter.checked) {
    filterStr += " grayscale(100%) brightness(1.1) contrast(1.2)";
  }
  video.style.filter = filterStr;
  gallery.style.setProperty('--viewfinder-filter', filterStr);
}

sliderHue.addEventListener('input', (e) => {
  hueVal.textContent = `${e.target.value}°`;
  applyViewfinderFilters();
});

toggleBwFilter.addEventListener('change', () => {
  applyViewfinderFilters();
});

function updatePreviewOverlayClasses() {
  gallery.className = `strip-preview ${activeTheme}-theme layout-${activeFrame}`;
}

function updateProgressHUD() {
  const count = capturedImages.length;
  const percentage = (count / maxFrameLimit) * 100;
  progressFill.style.width = `${percentage}%`;
  hudText.textContent = `${count} / ${maxFrameLimit} Slots Occupied`;
}

function resetSessionCaptureTrackers() {
  capturedImages = [];
  gallery.innerHTML = '';
  downloadBtn.classList.add('hidden');
  shareBtn.classList.add('hidden');
  activeBlobFile = null;
  updateProgressHUD();
}

// ================= CORE TIMED SHUTTER RUNNER =================
snapBtn.addEventListener('click', () => {
  if (capturedImages.length >= maxFrameLimit) {
    resetSessionCaptureTrackers();
  }

  snapBtn.disabled = true;
  let count = 3;
  countdownEl.textContent = count;
  countdownEl.classList.remove('hidden');

  const interval = setInterval(() => {
    count--;
    if (count > 0) {
      countdownEl.textContent = count;
    } else {
      clearInterval(interval);
      countdownEl.classList.add('hidden');
      
      playCameraAudioClick();
      flashOverlay.className = "flash-trigger"; 
      captureSlice();

      setTimeout(() => {
        flashOverlay.className = "flash-hide";
      }, 150);

      snapBtn.disabled = false;
    }
  }, 1000);
});

function captureSlice() {
  const ctx = canvas.getContext('2d');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  
  // 🔥 FIXED: Stitches filters directly onto the Canvas context grid array mapping
  let hueDeg = sliderHue.value;
  let filterStr = `hue-rotate(${hueDeg}deg)`;
  if (toggleBwFilter.checked) filterStr += " grayscale(100%) brightness(1.1) contrast(1.2)";
  ctx.filter = filterStr;

  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  ctx.setTransform(1, 0, 0, 1, 0, 0); 
  ctx.filter = "none";

  const dataUrl = canvas.toDataURL('image/png');
  capturedImages.push(dataUrl);

  // Create the white container frame slot for the live render panel
  const slot = document.createElement('div');
  slot.className = 'photo-slot'; 

  const img = document.createElement('img');
  img.src = dataUrl;
  
  // Nest the image inside the frame slot, then append to gallery
  slot.appendChild(img);
  gallery.appendChild(slot);
  
  updateProgressHUD();

  if (capturedImages.length > 0) {
    downloadBtn.classList.remove('hidden');
  }
}


// ================= SEAMLESS CANVAS STITCHING COMPOSITOR =================
function buildStitchedCanvasComposite(callback) {
  if (capturedImages.length === 0) return;

  const c = canvas.getContext('2d');
  
  // 1. ENLARGED PHOTO DIMENSIONS (Makes the pictures bigger on print)
  const FRAME_W = 220; 
  const FRAME_H = 180; 
  
  // Real photostrip layout structures
  const BORDER_SIZE = 10;     // Airmail outer striped pattern edge thickness
  const STRIP_PADDING = 8;    // Snug outer padding to maximize image area
  const PHOTO_BORDER = 6;     // Clean white frame around each individual photo
  const GAP = 6;              // Small, realistic spacing between photo units
  const BOTTOM_SPACE = 34;    // Optimized footer depth to safely accommodate texts & stamps

  let STRIP_W, STRIP_H;

  // Calculate clean, proportional bounding canvas sizes
  if (activeFrame === 'vertical') {
    STRIP_W = FRAME_W + (STRIP_PADDING * 2) + (BORDER_SIZE * 2) + (PHOTO_BORDER * 2);
    STRIP_H = ((FRAME_H + (PHOTO_BORDER * 2)) * capturedImages.length) + (GAP * (capturedImages.length - 1)) + (STRIP_PADDING * 2) + (BORDER_SIZE * 2) + BOTTOM_SPACE;
  } else {
    STRIP_W = ((FRAME_W + (PHOTO_BORDER * 2)) * capturedImages.length) + (GAP * (capturedImages.length - 1)) + (STRIP_PADDING * 2) + (BORDER_SIZE * 2);
    STRIP_H = FRAME_H + (STRIP_PADDING * 2) + (BORDER_SIZE * 2) + (PHOTO_BORDER * 2) + BOTTOM_SPACE;
  }

  canvas.width = STRIP_W;
  canvas.height = STRIP_H;

  c.clearRect(0, 0, STRIP_W, STRIP_H);

  // --- 2. GENERATE THE HIGH-CONTRAST AIRMAIL EDGE STRIPES ---
  if (activeTheme === 'mail') {
    c.save();
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, STRIP_W, STRIP_H);

    const stripeUnit = 10;
    const cycleLength = stripeUnit * 4; 
    
    for (let i = -STRIP_H; i < STRIP_W + STRIP_H; i += cycleLength) {
      c.fillStyle = '#b22222'; // Crimson Red
      c.beginPath();
      c.moveTo(i, 0); c.lineTo(i + stripeUnit, 0);
      c.lineTo(i + stripeUnit + STRIP_H, STRIP_H); c.lineTo(i + STRIP_H, STRIP_H);
      c.fill();

      c.fillStyle = '#1a3a6e'; // Postal Blue
      c.beginPath();
      c.moveTo(i + (stripeUnit * 2), 0); c.lineTo(i + (stripeUnit * 3), 0);
      c.lineTo(i + (stripeUnit * 3) + STRIP_H, STRIP_H); c.lineTo(i + (stripeUnit * 2) + STRIP_H, STRIP_H);
      c.fill();
    }
    c.restore();

    // Backdrop workspace filling
    c.fillStyle = '#f1ebd9'; 
    c.fillRect(BORDER_SIZE, BORDER_SIZE, STRIP_W - (BORDER_SIZE * 2), STRIP_H - (BORDER_SIZE * 2));
  } else {
    c.fillStyle = bgColors[activeTheme] || '#ffffff';
    c.fillRect(0, 0, STRIP_W, STRIP_H);
  }

  // --- 3. RENDER THE SEPARATE ENLARGED PHOTOS ---
  let loadedCount = 0;
  capturedImages.forEach((src, idx) => {
    const imgObj = new Image();
    imgObj.src = src;
    imgObj.onload = () => {
      let fx, fy;
      
      if (activeFrame === 'vertical') {
        fx = BORDER_SIZE + STRIP_PADDING + PHOTO_BORDER;
        fy = BORDER_SIZE + STRIP_PADDING + PHOTO_BORDER + (idx * (FRAME_H + (PHOTO_BORDER * 2) + GAP));
      } else {
        fx = BORDER_SIZE + STRIP_PADDING + PHOTO_BORDER + (idx * (FRAME_W + (PHOTO_BORDER * 2) + GAP));
        fy = BORDER_SIZE + STRIP_PADDING + PHOTO_BORDER;
      }

      // Draw individual solid white frame block under this exact image unit
      c.fillStyle = '#ffffff';
      c.fillRect(
        fx - PHOTO_BORDER, 
        fy - PHOTO_BORDER, 
        FRAME_W + (PHOTO_BORDER * 2), 
        FRAME_H + (PHOTO_BORDER * 2)
      );
      
      // Draw image snapshot frame
      c.drawImage(imgObj, fx, fy, FRAME_W, FRAME_H);

      // --- 4. CORNER DECORATIVE POSTAGE STAMP INTERLAYS ---
      if (activeTheme === 'mail') {
        const stampX = fx + FRAME_W - 26;
        const stampY = fy + 5;
        
        c.fillStyle = '#ffffff';
        c.fillRect(stampX, stampY, 22, 26);
        
        c.strokeStyle = '#b22222';
        c.lineWidth = 0.8;
        c.setLineDash([1.5, 1.5]); 
        c.strokeRect(stampX, stampY, 22, 26);
        c.setLineDash([]); 

        c.fillStyle = '#b22222';
        c.font = 'bold 6.5px "Courier Prime", monospace';
        c.textAlign = 'center';
        c.fillText('PH', stampX + 11, stampY + 10);
        c.fillText('¢30', stampX + 11, stampY + 20);
      }

      loadedCount++;
      if (loadedCount === capturedImages.length) {
        // --- 5. ADJUSTED CANCELLATION STAMP POSITION (Shifted Upward) ---
        if (activeTheme === 'mail') {
          c.save();
          // Shifted upward from the bottom line text coordinates to guarantee full readability
          c.translate(STRIP_W - 72, STRIP_H - 42);
          c.rotate(-10 * Math.PI / 180); 
          
          c.strokeStyle = 'rgba(26, 58, 110, 0.16)';
          c.lineWidth = 1;
          c.setLineDash([2, 1.5]);
          
          c.beginPath();
          c.ellipse(26, 8, 26, 9, 0, 0, Math.PI * 2);
          c.stroke();
          c.setLineDash([]);

          c.fillStyle = 'rgba(26, 58, 110, 0.16)';
          c.font = 'bold 7px "Courier Prime", monospace';
          c.textAlign = 'center';
          c.fillText('MANILA 1954', 26, 11);
          c.restore();
        }

        // --- 6. CLEAN, READABLE FOOTER BRANDING TEXT ---
        c.fillStyle = labelColors[activeTheme] || '#1a1d20';
        c.font = 'bold 8.5px "Courier Prime", monospace'; // Slightly boosted size for readability
        c.textBaseline = 'middle';
        c.textAlign = 'center';
        c.fillText(STRIP_BRANDS_DL[activeTheme] || 'FLASHSNAP STUDIO', STRIP_W / 2, STRIP_H - 16);
        
        callback();
      }
    };
  });
}

downloadBtn.addEventListener('click', () => {
  buildStitchedCanvasComposite(() => {
    const finalUrl = canvas.toDataURL('image/png');
    const dlLink = document.createElement('a');
    dlLink.download = `flashsnap-${activeTheme}-${Date.now()}.png`;
    dlLink.href = finalUrl;
    dlLink.click();
    
    canvas.toBlob((blob) => {
      activeBlobFile = new File([blob], `flashsnap-${Date.now()}.png`, { type: 'image/png' });
      shareBtn.classList.remove('hidden');
    }, 'image/png');
  });
});

// ================= UNIVERSAL DEVICE SYSTEM SOCIAL SHARE PIPELINE =================
shareBtn.addEventListener('click', async () => {
  if (!activeBlobFile) return;
  
  if (navigator.canShare && navigator.canShare({ files: [activeBlobFile] })) {
    try {
      await navigator.share({
        files: [activeBlobFile],
        title: 'My FlashSnap Film Strip Card',
        text: 'Just captured this premium aesthetic strip container via FlashSnap Photobooth Studio Core! 📸✨'
      });
    } catch (err) {
      console.log('Share workflow closed.', err);
    }
  } else {
    alert("Direct native application system sharing is blocked or unsupported on this specific browser environment. Please copy your downloaded image strip file and upload manually to your social media timelines!");
  }
});


document.addEventListener("DOMContentLoaded", () => {
  const contactForm = document.getElementById("standalone-contact-form");
  const successBlock = document.getElementById("contact-success-block");

  if (contactForm) {
    contactForm.addEventListener("submit", async (event) => {
      // 1. Prevent standard page reload behavior
      event.preventDefault();

      // 2. Gather form data to send to Formspree
      const formData = new FormData(contactForm);

      // 3. Make the form disappear smoothly right away for a professional look
      contactForm.classList.add("form-fade-out");

      // 4. Send the data to your email in the background
      try {
        const response = await fetch(contactForm.action, {
          method: contactForm.method,
          body: formData,
          headers: {
            'Accept': 'application/json'
          }
        });

        if (response.ok) {
          // 5. If successful, completely clear form and show your thank you message
          setTimeout(() => {
            contactForm.style.display = "none";
            successBlock.classList.add("contact-success-visible");
          }, 300);
        } else {
          alert("Oops! There was a problem submitting your form. Please try again.");
          contactForm.classList.remove("form-fade-out");
        }
      } catch (error) {
        alert("Network error. Please check your internet connection.");
        contactForm.classList.remove("form-fade-out");
      }
    });
  }
});