// Mobile navigation and automatic footer year.
document.addEventListener("DOMContentLoaded", function () {
    const menu = document.getElementById("menuToggle");
    const links = document.getElementById("navLinks");
    const year = document.getElementById("year");

    function closeMenu() {
        links.classList.remove("show");
        menu.setAttribute("aria-expanded", "false");
        menu.setAttribute("aria-label", "Open navigation");
        menu.textContent = "☰";
    }

    if (menu && links) {
        menu.addEventListener("click", function () {
            if (links.classList.contains("show")) {
                closeMenu();
            } else {
                links.classList.add("show");
                menu.setAttribute("aria-expanded", "true");
                menu.setAttribute("aria-label", "Close navigation");
                menu.textContent = "×";
            }
        });
        links.querySelectorAll("a").forEach(function (link) {
            link.addEventListener("click", closeMenu);
        });
        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape") closeMenu();
        });
    }
    if (year) year.textContent = new Date().getFullYear();
});
