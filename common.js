// ================= ELEMENTS =================

const siteHeader = document.querySelector(".site-header");
const navbar = document.querySelector(".navbar");
const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelectorAll(".nav-links a");

const loginButton = document.querySelector(".login-btn");

const accountWrap =
  document.querySelector("[data-account-wrap]");

const accountTrigger =
  document.querySelector("[data-account-trigger]");

const accountMenu =
  document.querySelector("[data-account-menu]");

const accountName =
  document.querySelector("[data-account-name]");

const accountInitial =
  document.querySelector("[data-account-initial]");

// ================= HEADER SCROLL =================

function updateHeaderState() {
  if (!siteHeader) return;

  siteHeader.classList.toggle(
    "header-scrolled",
    window.scrollY > 8
  );
}

window.addEventListener(
  "scroll",
  updateHeaderState,
  { passive: true }
);

updateHeaderState();

// ================= MOBILE NAV =================

function closeMobileNav() {
  if (!navbar || !navToggle) return;

  navbar.classList.remove("nav-open");

  navToggle.setAttribute(
    "aria-expanded",
    "false"
  );

  navToggle.setAttribute(
    "aria-label",
    "Open navigation menu"
  );
}

if (navbar && navToggle) {
  navToggle.addEventListener("click", event => {
    event.stopPropagation();

    navbar.classList.toggle("nav-open");

    const isOpen =
      navbar.classList.contains("nav-open");

    navToggle.setAttribute(
      "aria-expanded",
      String(isOpen)
    );

    navToggle.setAttribute(
      "aria-label",
      isOpen
        ? "Close navigation menu"
        : "Open navigation menu"
    );
  });

  navLinks.forEach(link => {
    link.addEventListener(
      "click",
      closeMobileNav
    );
  });

  document.addEventListener("click", event => {
    if (
      navbar.classList.contains("nav-open") &&
      !navbar.contains(event.target)
    ) {
      closeMobileNav();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 900) {
      closeMobileNav();
    }
  });
}

// ================= ACCOUNT MENU =================

function closeAccountMenu() {
  if (!accountMenu || !accountTrigger) return;

  accountMenu.hidden = true;

  accountTrigger.setAttribute(
    "aria-expanded",
    "false"
  );
}

if (accountTrigger && accountMenu) {
  accountTrigger.addEventListener(
    "click",
    event => {
      event.stopPropagation();

      const willOpen =
        accountMenu.hidden;

      accountMenu.hidden =
        !willOpen;

      accountTrigger.setAttribute(
        "aria-expanded",
        String(willOpen)
      );
    }
  );

  document.addEventListener(
    "click",
    event => {
      if (
        accountWrap &&
        !accountWrap.contains(event.target)
      ) {
        closeAccountMenu();
      }
    }
  );
}

// ================= ESCAPE KEY =================

document.addEventListener(
  "keydown",
  event => {
    if (event.key !== "Escape") return;

    closeMobileNav();
    closeAccountMenu();
  }
);

// ================= FALLBACK LOGIN BUTTON =================

function makeLoginButtonClickable(url) {
  if (!loginButton) return;

  if (loginButton.tagName === "A") {
    loginButton.href = url;
    return;
  }

  loginButton.setAttribute("role", "link");
  loginButton.setAttribute("tabindex", "0");

  loginButton.onclick = () => {
    window.location.href = url;
  };

  loginButton.onkeydown = event => {
    if (
      event.key === "Enter" ||
      event.key === " "
    ) {
      event.preventDefault();
      window.location.href = url;
    }
  };
}

// ================= LOGIN STATUS =================

async function loadLoginStatus() {
  try {
    const response = await fetch(
      "auth_status.php",
      {
        credentials: "same-origin",
        cache: "no-store"
      }
    );

    if (!response.ok) {
      throw new Error(
        "Could not check login status."
      );
    }

    const data = await response.json();

    if (data.logged_in) {
      showLoggedInState(data.username || "User");
    } else {
      showLoggedOutState();
    }

  } catch (error) {
    console.error(error);
    showLoggedOutState();
  }
}

// ================= AUTH UI =================

function showLoggedInState(username) {
  if (accountWrap) {
    accountWrap.classList.remove("hidden");
  }

  if (loginButton) {
    loginButton.classList.add("hidden");
  }

  if (accountName) {
    accountName.textContent = username;
  }

  if (accountInitial) {
    accountInitial.textContent =
      username.trim().charAt(0) || "U";
  }

  // Fallback for pages that still use old navbar.
  if (!accountWrap && loginButton) {
    loginButton.classList.remove("hidden");

    loginButton.textContent =
      `${username} · Logout`;

    loginButton.setAttribute(
      "title",
      `Logged in as ${username}`
    );

    makeLoginButtonClickable(
      "logout.php"
    );
  }
}

function showLoggedOutState() {
  if (accountWrap) {
    accountWrap.classList.add("hidden");
  }

  if (!loginButton) return;

  loginButton.classList.remove("hidden");
  loginButton.textContent = "Login";

  loginButton.setAttribute(
    "title",
    "Login to LANGJAP"
  );

  makeLoginButtonClickable(
    "login.php"
  );
}

// ================= START =================

loadLoginStatus();