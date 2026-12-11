/* Mobile hamburger menu: shows the current page name + a button that opens the links */
(function () {
  var nav = document.querySelector("nav.main-nav");
  if (!nav) return;
  var btn = nav.querySelector(".menu-btn");
  var label = nav.querySelector(".menu-label");
  var active = nav.querySelector("a.active");
  label.textContent = active ? active.textContent : "Menu";

  btn.addEventListener("click", function () {
    var open = nav.classList.toggle("open");
    btn.setAttribute("aria-expanded", open ? "true" : "false");
  });
})();
