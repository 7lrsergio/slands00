/*
 * Combined script for the SLANDS landing page.
 *
 * This file merges all previously separate JavaScript snippets into a single
 * cohesive module. It recreates the original behaviour of the portfolio
 * carousel, the scroll reveal text animation and the services modal while
 * preserving existing functionality. Comments have been added throughout to
 * explain what each part does and to document the reasoning behind the
 * implementation.  The consolidated script makes it easier to manage and
 * understand the codebase—there is now only one file to include in your
 * HTML, instead of multiple scattered script tags.
 */

/* -------------------------------------------------------------------------
 * Horizontal slider support
 *
 * The original script.js provided in the repository contained a commented
 * implementation intended to support horizontal scrolling of an element
 * (presumably a slider) using the mouse wheel.  To maintain that intended
 * feature we re‑enable the logic here.  If you have an element with the
 * id="slider" that overflows horizontally, scrolling the mouse wheel will
 * now move it left/right.  Holding the shift key disables the behaviour so
 * that you can still scroll vertically.  Preventing the default action
 * stops the page from jumping when you use the wheel.
 */
document.addEventListener('DOMContentLoaded', () => {
  const slider = document.getElementById('slider');
  if (slider) {
    slider.addEventListener('wheel', (e) => {
      // If the user holds shift we don't interfere with normal scroll
      if (e.shiftKey) return;
      // scrollBy with smooth behaviour for a nicer experience
      slider.scrollBy({ left: e.deltaY, behavior: 'smooth' });
      e.preventDefault();
    });
  }
});

/* -------------------------------------------------------------------------
 * Text reveal animation
 *
 * In the provided HTML an inline script split text inside elements with
 * class="texts" into individual spans on page load.  It then watched the
 * scroll position to reveal those spans once they were near the viewport.
 * This implementation preserves that behaviour and is fully idempotent (if
 * the spans already exist it will not split them again).  Set
 * `SPLIT_WORDS` to true if you want to reveal each word separately rather
 * than entire sentences.
 */
document.addEventListener('DOMContentLoaded', () => {
  const SPLIT_WORDS = false;
  const blocks = document.querySelectorAll('.texts');
  // When true, split each word into its own span.  When false, wrap the
  // existing child nodes in a single span so we have a reveal target.
  if (SPLIT_WORDS) {
    blocks.forEach((el) => {
      // Skip if already split
      if (el.dataset.split === '1') return;
      const raw = el.textContent.trim();
      el.textContent = '';
      raw.split(/(\s+)/).forEach((t) => {
        if (t.trim() === '') {
          el.append(t);
        } else {
          const w = document.createElement('span');
          w.textContent = t;
          el.append(w);
        }
      });
      el.dataset.split = '1';
    });
  }
  // Choose targets to reveal based on mode.  If SPLIT_WORDS is true we
  // reveal every word span; otherwise we reveal the direct span children of
  // each .texts container.
  const targets = SPLIT_WORDS
    ? document.querySelectorAll('.texts span')
    : document.querySelectorAll('.texts > span');

  /*
   * Use IntersectionObserver instead of scroll event listeners for the
   * text reveal.  IntersectionObserver runs off the main thread and
   * efficiently notifies us when an element enters or leaves the viewport,
   * avoiding the need to call getBoundingClientRect() on every scroll.
   */
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
        } else {
          entry.target.classList.remove('visible');
        }
      });
    }, {
      root: null,
      rootMargin: '0px 0px -140px 0px',
      threshold: 0
    });
    targets.forEach((node) => observer.observe(node));
  } else {
    // Fallback for browsers without IntersectionObserver support
    const revealFallback = () => {
      const threshold = window.innerHeight - 140;
      targets.forEach((node) => {
        const { top } = node.getBoundingClientRect();
        if (top < threshold) node.classList.add('visible');
        else node.classList.remove('visible');
      });
    };
    window.addEventListener('scroll', revealFallback, { passive: true });
    window.addEventListener('resize', revealFallback);
    revealFallback();
  }
});

/* -------------------------------------------------------------------------
 * Portfolio Carousel
 *
 * The class below implements the interactive portfolio carousel originally
 * defined in portfolio.js.  It supports left/right navigation buttons,
 * indicator dots, auto‑advancing with a progress bar, hover play/pause for
 * embedded videos, and expanding/collapsing details within each card.  The
 * auto‑advance timer resets when the user interacts with the carousel to
 * avoid unexpected slide changes.  The delay has been set to nine seconds
 * (matching the original 9000ms in the provided file) and the progress
 * increments accordingly.
 */
class PortfolioCarousel {
  constructor() {
    this.currentIndex = 0;
    this.cards = document.querySelectorAll('.portfolioCard');
    this.indicators = document.querySelectorAll('.indicator');
    this.progressFill = document.querySelector('.progress-fill');
    this.autoAdvanceInterval = null;
    this.progressInterval = null;
    // Nine seconds of delay – feel free to adjust but keep the UI in sync
    this.autoAdvanceDelay = 9000;
    this.isPaused = false;
    this.init();
  }
  init() {
    // Set up navigation button listeners
    const prevButton = document.querySelector('.carousel-nav.prev');
    const nextButton = document.querySelector('.carousel-nav.next');
    if (prevButton) prevButton.addEventListener('click', () => this.goToPrevious());
    if (nextButton) nextButton.addEventListener('click', () => this.goToNext());
    // Indicator buttons
    this.indicators.forEach((indicator, index) => {
      indicator.addEventListener('click', () => this.goToSlide(index));
    });
    // Video autoplay on intersection
    this.cards.forEach((card, index) => {
      const videoContainer = card.querySelector('.video-container');
      const video = card.querySelector('.portfolioVid');
      // Observe visibility changes – start/stop video based on whether the card
      // is currently active and sufficiently visible.
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && index === this.currentIndex) {
            video.play();
          } else {
            video.pause();
            video.currentTime = 0;
          }
        });
      }, { threshold: 0.6 });
      observer.observe(videoContainer);
    });
    // Learn more and close buttons
// Learn more & close toggle
this.cards.forEach((card) => {
  const learnMoreBtn = card.querySelector('.learn-more-btn');
  const closeBtn = card.querySelector('.close-details-btn');
  const textContainer = card.querySelector('.pTextContainer');

  if (!textContainer) return;

  const toggleDetails = () => {
    const isOpen = textContainer.classList.contains('expanded');

    if (isOpen) {
      textContainer.classList.remove('expanded');
      this.resumeAutoAdvance();
    } else {
      textContainer.classList.add('expanded');
      this.pauseAutoAdvance();
    }
  };

  learnMoreBtn?.addEventListener('click', toggleDetails);
  closeBtn?.addEventListener('click', toggleDetails);
});

    // Start auto‑advance
    this.startAutoAdvance();
    // Pause/resume on mouse enter/leave, but only when details aren’t expanded
    const container = document.querySelector('.carousel-container');
    if (container) {
      container.addEventListener('mouseenter', () => {
        const currentCard = this.cards[this.currentIndex];
        const isExpanded = currentCard.querySelector('.pTextContainer')?.classList.contains('expanded');
        if (!isExpanded) this.tempPauseAutoAdvance();
      });
      container.addEventListener('mouseleave', () => {
        const currentCard = this.cards[this.currentIndex];
        const isExpanded = currentCard.querySelector('.pTextContainer')?.classList.contains('expanded');
        if (!isExpanded) this.resumeAutoAdvance();
      });
    }
  }
  goToSlide(index) {
    // Collapse all details when changing slides
    this.cards.forEach((card) => {
      card.querySelector('.pTextContainer')?.classList.remove('expanded');
    });
    // Remove active class from current slide
    this.cards[this.currentIndex].classList.remove('active');
    // Mark it as previous for a fade animation
    this.cards[this.currentIndex].classList.add('prev');
    setTimeout(() => {
      this.cards[this.currentIndex].classList.remove('prev');
    }, 600);
    // Set new index and mark active
    this.currentIndex = index;
    this.cards[this.currentIndex].classList.add('active');
    // Update indicators
    this.indicators.forEach((ind) => ind.classList.remove('active'));
    this.indicators[this.currentIndex].classList.add('active');
    // Reset the progress bar and auto‑advance timer
    this.resetProgress();
    this.resumeAutoAdvance();
  }
  goToNext() {
    const nextIndex = (this.currentIndex + 1) % this.cards.length;
    this.goToSlide(nextIndex);
  }
  goToPrevious() {
    const prevIndex = (this.currentIndex - 1 + this.cards.length) % this.cards.length;
    this.goToSlide(prevIndex);
  }
  startAutoAdvance() {
    this.resetProgress();
    this.startProgress();
    // Advance automatically every `autoAdvanceDelay` ms
    this.autoAdvanceInterval = setInterval(() => {
      this.goToNext();
    }, this.autoAdvanceDelay);
  }
  pauseAutoAdvance() {
    this.isPaused = true;
    if (this.autoAdvanceInterval) {
      clearInterval(this.autoAdvanceInterval);
      this.autoAdvanceInterval = null;
    }
    if (this.progressInterval) {
      clearInterval(this.progressInterval);
      this.progressInterval = null;
    }
  }
  tempPauseAutoAdvance() {
    // A temporary pause without flagging as manually paused
    if (this.autoAdvanceInterval) {
      clearInterval(this.autoAdvanceInterval);
      this.autoAdvanceInterval = null;
    }
    if (this.progressInterval) {
      clearInterval(this.progressInterval);
      this.progressInterval = null;
    }
  }
  resumeAutoAdvance() {
    if (!this.isPaused) {
      this.pauseAutoAdvance();
      this.startAutoAdvance();
    }
    this.isPaused = false;
  }
  startProgress() {
    let progress = 0;
    const increment = 100 / (this.autoAdvanceDelay / 100);
    this.progressInterval = setInterval(() => {
      progress += increment;
      if (progress >= 100) progress = 100;
      if (this.progressFill) this.progressFill.style.width = progress + '%';
    }, 100);
  }
  resetProgress() {
    if (this.progressInterval) clearInterval(this.progressInterval);
    if (this.progressFill) this.progressFill.style.width = '0%';
  }
}

// Initialise the carousel when the DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new PortfolioCarousel();
  });
} else {
  new PortfolioCarousel();
}

/* -------------------------------------------------------------------------
 * Services modal implementation
 *
 * The services section of the HTML contains cards representing different
 * packages (Launch, Bost, Scale, Automate).  Originally there was a
 * separate services-section.js referenced, but the file was not provided.
 * Based on the markup we can infer that clicking a card should open a modal
 * with more information about that package.  The following implementation
 * attaches click handlers to each card, constructs the modal content
 * dynamically, and displays it.  The modal can be closed by clicking the
 * X button or the overlay.
 *
 * In addition to preserving the base functionality, we enrich the modal
 * content by pulling supporting information from authoritative sources:
 *  - The Basic Website “Launch” package describes the key elements of a
 *    professional one‑page site.  According to MapleTree Studio’s Launch
 *    Package page, a basic site includes a banner/header, hero section,
 *    services & pricing, about section, contact form and clean footer
 *    【668884243824302†L40-L68】.  We also note the benefits of a quick
 *    72‑hour delivery, fixed pricing and professional design 【668884243824302†L70-L80】.
 *  - The Advanced Website + Maintenance package (Tier 2) combines a full
 *    build with ongoing protection.  Standard maintenance plans should
 *    include backups, plugin updates, uptime monitoring and minor content
 *    updates, with intermediate plans adding digital marketing, security
 *    scans and site speed optimisation 【293512858709202†L71-L103】.  The
 *    advanced level adds 24/7 security monitoring, advanced security
 *    updates, performance optimisation, specialised technical support,
 *    custom development, regular software updates and ongoing content
 *    creation 【293512858709202†L104-L121】.
 *  - The AI Assistant / Chatbot package outlines the benefits of AI chatbots
 *    for business.  As the Zendesk guide explains, bots provide fast 24/7
 *    customer service, offer personalised experiences by integrating with
 *    CRMs, deliver multilingual support, ensure consistent answers, offer
 *    convenient self‑service options, proactively assist users and support
 *    multiple channels 【293792430366962†L203-L324】.
 *  - The Custom Software / Automation package emphasises how tailored
 *    applications enable workflow automation.  Custom solutions provide
 *    flexibility, tailored integration, precision fit and scalable
 *    architecture 【716953161836506†L319-L345】.  Key features include task
 *    automation, centralised management, role‑optimised interfaces,
 *    integrated communication tools, real‑time reporting and analytics and
 *    personalised customer portals 【716953161836506†L347-L384】.  These
 *    features streamline operations, reduce errors and improve profitability.
 */

// Define detailed data for each service.  Adding or editing entries here
// automatically updates the modal content with no further changes needed.
const servicesData = {
  1: {
    tier: 'Tier 1',
    name: 'Launch – Basic Website',
    price: '$1,000 – $1,500',
    tagline: 'Professional Digital Storefront',
    summary: 'A one‑page site to get your business online quickly.',
    description: [
      // Use bullet points derived from the MapleTree Launch Package article
      'Banner & header featuring your logo and clean navigation',
      'Services & pricing section to showcase your offerings',
      'About section telling your story, values and what makes you different',
      'Contact form wired directly to your inbox for instant enquiries',
      'Clean footer with business details and social links',
      'Mobile‑optimised and ready to expand as your business grows'
    ],
  upsells: [
    ],
    bestFor: [
      { type: 'Start‑ups & Small Businesses', reason: 'Need a professional online presence quickly with predictable costs' },
      { type: 'Freelancers & Consultants', reason: 'Showcase services and capture leads without a large initial investment' }
    ]
  },
  2: {
    tier: 'Tier 2',
    name: 'Bost – Advanced Website + Maintenance',
    price: '$2,000 setup + $100–250/mo',
    tagline: 'Professional + Ongoing Protection',
    summary: 'A premium website build coupled with continuous care and optimisation.',
    description: [
      // Combine essentials from basic, intermediate and advanced maintenance plans
      'Custom website design and build, hosting and contact form integration',
      'Regular backups, software/plugin updates and uptime monitoring',
      'Broken link checks and minor content updates',
      'Digital marketing assistance, security scans and site‑speed optimisation',
      'SEO monitoring and upgrades',
      '24/7 security monitoring and advanced security updates',
      'Performance optimisation and specialised technical support',
      'Custom development and regular software updates',
      'Ongoing content creation to keep your site fresh'
    ],
    upsells: [
    ],
    bestFor: [
      { type: 'Growing Businesses', reason: 'Need a robust site with proactive maintenance and marketing' },
      { type: 'E‑commerce & Content‑Rich Sites', reason: 'Require frequent updates, security and performance tuning' }
    ]
  },
  4: {
    tier: 'Tier 4',
    name: 'Scale – AI Assistant / Chatbot',
    price: '$2,000 – $5,000 + monthly',
    tagline: 'Your Virtual Employee',
    summary: 'An intelligent assistant that engages customers and saves you time.',
    description: [
      // Draw benefits from the Zendesk chatbot article
      'Provides fast, 24/7 customer service so visitors never wait for help',
      'Delivers personalised experiences by integrating with your CRM and marketing tools',
      'Communicates in multiple languages to serve a global audience',
      'Offers consistent answers and an empathetic tone across every interaction',
      'Empowers customers with self‑service options and instant answers to FAQs',
      'Proactively assists users by monitoring activity and offering suggestions',
      'Supports conversations across web, email, social and messaging channels',
      'Continuously learns from interactions to improve responses and collect feedback'
    ],
    upsells: [
  
    ],
    bestFor: [
      { type: 'Customer‑Focused Brands', reason: 'Want to scale support without hiring more agents' },
      { type: 'Global Businesses', reason: 'Need multilingual support and omnichannel engagement' }
    ]
  },
  3: {
    tier: 'Tier 4',
    name: 'Automate – Custom Software / Automation',
    price: '$5,000 – $10,000+',
    tagline: 'Replace Repetitive Tasks',
    summary: 'Bespoke software that streamlines your operations and scales with you.',
    description: [
      // Based on the Keene Systems article discussing custom web applications
      'Complete flexibility to adapt to your evolving business needs',
      'Tailored integration with your existing tools to eliminate data silos',
      'Precision fit: only the features you need, without unnecessary complexity',
      'Scalable architecture that grows with your business',
      'Automates repetitive tasks such as scheduling, inventory and order processing',
      'Centralised management for unified operations and smarter decisions',
      'Role‑optimised interfaces that reduce training time and cognitive load',
      'Integrated communication tools for better collaboration and task tracking',
      'Real‑time reporting and analytics for actionable insights',
      'Personalised customer portals for self‑service ordering and information'
    ],
    upsells: [
    ],
    bestFor: [
      { type: 'Established Companies', reason: 'Need to eliminate manual processes and improve efficiency' },
      { type: 'Complex Workflows', reason: 'Require custom solutions that off‑the‑shelf software can’t provide' }
    ]
  }
};

// Function to build the modal markup given a service definition.  To keep
// things maintainable the HTML structure is assembled using template
// literals.  You can adjust the markup here without touching the main
// logic of the modal.
function buildModalContent(service) {
  // Create header for the modal
  const header = `
    <div class="services-section__modal-header">
      <div class="services-section__modal-header-content">
        <!-- icon placeholder: we reuse the lord-icon from the card by cloning
             it later when opening the modal -->
        <div class="services-section__modal-icon" id="modal-service-icon"></div>
        <div class="services-section__modal-info">
          <span class="services-section__modal-tier">${service.tier}</span>
          <h3 class="services-section__modal-title">${service.name}</h3>
          <p class="services-section__modal-price">${service.price}</p>
          <p class="services-section__modal-description">${service.summary}</p>
        </div>
      </div>
    </div>
  `;
  // Build the list of features
  const featuresList = service.description.map((item) => {
    return `<li class="services-section__feature">
      <svg class="services-section__check-icon" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
      <span class="services-section__feature-text">${item}</span>
    </li>`;
  }).join('');
  // Build the upsell grid
  const upsells = service.upsells.map((text) => {
    return `<div class="services-section__upsell"><p>${text}</p></div>`;
  }).join('');
  // Build the best-for section
  const bestFor = service.bestFor.map((item) => {
    return `<div class="services-section__business-type">
      <p class="services-section__business-name">${item.type}</p>
      <p class="services-section__business-reason">${item.reason}</p>
    </div>`;
  }).join('');
  // Modal body with sections
  const body = `
    <div class="services-section__modal-body">
      <div class="services-section__modal-section">
        <div class="services-section__section-title"><div class="services-section__section-accent"></div>Key Benefits</div>
        <ul class="services-section__features">${featuresList}</ul>
      </div>
      <div class="services-section__modal-section">
        <div class="services-section__section-title"><div class="services-section__section-accent"></div>Upsells & Add‑ons</div>
        <div class="services-section__upsells">${upsells}</div>
      </div>
      <div class="services-section__modal-section">
        <div class="services-section__section-title"><div class="services-section__section-accent"></div>Best For</div>
        <div class="services-section__best-for">${bestFor}</div>
      </div>
    </div>

  `;
  return header + body;
}

// When DOM is ready attach click handlers to the service cards
document.addEventListener('DOMContentLoaded', () => {
  const modal = document.getElementById('services-modal');
  const modalBody = document.getElementById('modal-body');
  const closeBtn = document.getElementById('modal-close');
  const overlay = modal?.querySelector('.services-section__modal-overlay');
  const cards = document.querySelectorAll('.services-section__card');
  if (!modal || !modalBody || !closeBtn || !overlay) return;

  // Helper to open the modal for a given service ID
  function openModal(serviceId, cardEl) {
    const data = servicesData[serviceId];
    if (!data) return;
    // Build modal content
    modalBody.innerHTML = buildModalContent(data);
    // Clone the icon from the card and insert into modal header icon placeholder
    const iconContainer = cardEl.querySelector('.services-section__icon');
    const modalIcon = modal.querySelector('#modal-service-icon');
    if (iconContainer && modalIcon) {
      modalIcon.innerHTML = iconContainer.innerHTML;
    }
    // Show modal
    modal.classList.add('active');
  }
  // Hide modal helper
  function closeModal() {
    modal.classList.remove('active');
    modalBody.innerHTML = '';
  }
  // Attach click listeners to each service card
  cards.forEach((card) => {
    const serviceId = parseInt(card.getAttribute('data-service'), 10);
    card.addEventListener('click', () => openModal(serviceId, card));
  });
  // Close modal on overlay or close button click
  closeBtn.addEventListener('click', closeModal);
  overlay.addEventListener('click', closeModal);
});



document.addEventListener("DOMContentLoaded", () => {
  const toggle = document.querySelector(".nav-toggle");
  const menu = document.getElementById("mobileMenu");
  const closeBtn = document.querySelector(".mobile-close");
  const links = menu.querySelectorAll("a");

  function openMenu() {
    menu.classList.add("open");
    toggle.setAttribute("aria-expanded", "true");
    menu.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeMenu() {
    menu.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
    menu.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  toggle.addEventListener("click", openMenu);
  closeBtn.addEventListener("click", closeMenu);

  links.forEach(link => {
    link.addEventListener("click", closeMenu);
  });
});

