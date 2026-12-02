(() => {
  "use strict";

  const TIME_ZONE = "Asia/Ho_Chi_Minh";
  const TIME_FORMAT = new Intl.DateTimeFormat("vi-VN", {
    timeZone: TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  });
  const DATE_FORMAT = new Intl.DateTimeFormat("vi-VN", {
    timeZone: TIME_ZONE,
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  });

  function buildClock() {
    const actions = document.querySelector(".site-header .header-actions");
    if (!actions || actions.querySelector(".tb-home-clock")) return;

    const clock = document.createElement("div");
    clock.className = "tb-home-clock";
    clock.setAttribute("role", "group");
    clock.setAttribute("aria-label", "Đồng hồ theo giờ Việt Nam");
    clock.innerHTML = `
      <svg class="tb-home-clock-icon" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9"></circle>
        <path d="M12 7v5l3.4 2"></path>
      </svg>
      <span class="tb-home-clock-copy">
        <time class="tb-home-clock-time">
          <span class="tb-home-clock-main">--:--</span><span class="tb-home-clock-seconds">:--</span>
        </time>
        <span class="tb-home-clock-date"></span>
      </span>`;

    const search = actions.querySelector('button[aria-label="Tìm kiếm"], .icon-button[aria-label*="Tìm"]');
    if (search) actions.insertBefore(clock, search);
    else actions.prepend(clock);

    const main = clock.querySelector(".tb-home-clock-main");
    const seconds = clock.querySelector(".tb-home-clock-seconds");
    const date = clock.querySelector(".tb-home-clock-date");
    const time = clock.querySelector(".tb-home-clock-time");

    function update() {
      const now = new Date();
      const parts = Object.fromEntries(TIME_FORMAT.formatToParts(now).map(part => [part.type, part.value]));
      const dateText = DATE_FORMAT.format(now);
      main.textContent = parts.hour + ":" + parts.minute;
      seconds.textContent = ":" + parts.second;
      date.textContent = dateText;
      time.dateTime = now.toISOString();
      clock.setAttribute("aria-label", "Giờ Việt Nam " + parts.hour + ":" + parts.minute + ":" + parts.second + ", " + dateText);
    }

    update();
    window.setInterval(update, 1000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", buildClock, { once: true });
  } else {
    buildClock();
  }
})();
