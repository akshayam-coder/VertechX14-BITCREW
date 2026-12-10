// GHOST PAPER DASHBOARD

console.log("Ghost Paper Dashboard Loaded Successfully!");

// Display welcome message
document.addEventListener("DOMContentLoaded", function () {
    console.log("Dashboard is ready.");

    // Quick action buttons
    const buttons = document.querySelectorAll(".action-card button");

    buttons.forEach(function (button) {
        button.addEventListener("click", function () {
            alert(button.innerText + " section will be available soon!");
        });
    });
});


// NOTIFICATION FUNCTIONALITY

document.addEventListener("DOMContentLoaded", function () {

    const notificationBtn = document.getElementById("notificationBtn");
    const notificationPanel = document.getElementById("notificationPanel");

    if (!notificationBtn || !notificationPanel) {
        console.log("Notification elements not found!");
        return;
    }

    notificationBtn.onclick = function (event) {
        event.stopPropagation();
        notificationPanel.hidden = !notificationPanel.hidden;
        console.log("Notification clicked!");
    };

    document.addEventListener("click", function (event) {
        if (!event.target.closest(".notification-wrapper")) {
            notificationPanel.hidden = true;
        }
    });

});

// LIVE CLOCK FUNCTIONALITY

document.addEventListener("DOMContentLoaded", function () {

    function updateClock() {

        const timeElement = document.getElementById("currentTime");
        const dateElement = document.getElementById("currentDate");

        if (!timeElement || !dateElement) return;

        const now = new Date();

        timeElement.textContent = now.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: true
        });

        dateElement.textContent = now.toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    }

    updateClock();
    setInterval(updateClock, 1000);

});
document.addEventListener("DOMContentLoaded", function () {

    const btn = document.getElementById("profileBtn");
    const menu = document.getElementById("profileMenu");

    if (btn && menu) {
        btn.addEventListener("click", function () {
            menu.hidden = !menu.hidden;
        });

        document.addEventListener("click", function (event) {
            if (!event.target.closest(".profile-dropdown")) {
                menu.hidden = true;
            }
        });
    }

});
// SIDEBAR TOGGLE

document.addEventListener("DOMContentLoaded", function () {

    const toggle = document.getElementById("sidebarToggle");
    const dashboard = document.querySelector(".dashboard");

    if (toggle && dashboard) {
        toggle.addEventListener("click", function () {
            dashboard.classList.toggle("sidebar-hidden");
        });
    }

});
/* =================================
   GHOST PAPER - DASHBOARD SEARCH
================================= */

document.addEventListener("DOMContentLoaded", function () {

    const searchInput = document.getElementById("dashboardSearch");
    const searchStatus = document.getElementById("searchStatus");

    if (!searchInput) return;

    // All dashboard items that can be searched
    const searchableItems = document.querySelectorAll(
        ".sidebar nav a, " +
        ".stat-card, " +
        ".action-card, " +
        ".status-box, " +
        ".activity-item"
    );

    // Dashboard sections
    const sections = document.querySelectorAll(
        ".stats, " +
        ".quick-section, " +
        ".system-status, " +
        ".activity-section"
    );

    searchInput.addEventListener("input", function () {

        const query = searchInput.value.trim().toLowerCase();

        let matchCount = 0;

        // Search dashboard items
        searchableItems.forEach(function (item) {

            const itemText = item.textContent.toLowerCase();

            const isMatch = itemText.includes(query);

            if (query === "" || isMatch) {

                item.classList.remove("search-hidden");
                matchCount++;

            } else {

                item.classList.add("search-hidden");

            }

        });

        // Hide sections with no matching items
        sections.forEach(function (section) {

            const items = section.querySelectorAll(
                ".stat-card, .action-card, .status-box, .activity-item"
            );

            const hasVisibleItem = Array.from(items).some(
                item => !item.classList.contains("search-hidden")
            );

            section.classList.toggle(
                "search-hidden",
                query !== "" && !hasVisibleItem
            );

        });

        // Display search results message
        if (searchStatus) {

            if (query === "") {

                searchStatus.textContent = "";

            } else if (matchCount > 0) {

                searchStatus.textContent =
                    matchCount + " matching items found.";

            } else {

                searchStatus.textContent =
                    "No matching items found.";

            }

        }

    });

});