document.getElementById("survey-form").addEventListener("reset", function () {
      window.setTimeout(function () {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      });
    });

    (function () {
      const loader = document.getElementById("loader");
      const content = document.querySelector("main");
      const logo = loader.querySelector(".logo-base");
      const fill = loader.querySelector(".logo-fill");
      let finished = false;
      let started = false;
      let fallback;
      let hideTimeout;
      let sellersLoading = false;
      let animationFinished = false;

      window.surveyPageLoader = {
        setBusy: function (busy, label) {
          sellersLoading = busy;
          if (busy) {
            window.clearTimeout(hideTimeout);
            finished = false;
            loader.hidden = false;
            loader.classList.remove("is-finished");
            loader.setAttribute("aria-label", label || "Guardando relevamiento");
            content.inert = true;
            content.setAttribute("aria-busy", "true");
          } else if (animationFinished) {
            finishLoader();
          }
        }
      };

      function finishLoader() {
        animationFinished = true;
        window.clearTimeout(fallback);
        if (sellersLoading) return;
        if (finished) return;
        finished = true;
        window.clearTimeout(fallback);
        loader.classList.add("is-finished");
        content.inert = false;
        content.removeAttribute("aria-busy");
        content.classList.add("fade-in");
        hideTimeout = window.setTimeout(function () { loader.hidden = true; }, 400);
      }

      function startLoader() {
        if (started || finished) return;
        started = true;
        if (!logo.naturalWidth) {
          finishLoader();
          return;
        }
        loader.classList.add("is-running");
      }

      loader.hidden = false;
      content.inert = true;
      content.setAttribute("aria-busy", "true");
      fill.addEventListener("animationend", function (event) {
        if (event.target === fill && event.animationName === "llenar") finishLoader();
      });
      logo.addEventListener("load", startLoader, { once: true });
      logo.addEventListener("error", finishLoader, { once: true });
      fallback = window.setTimeout(finishLoader, 6000);
      if (logo.complete) startLoader();
      window.addEventListener("pageshow", function (event) {
        if (event.persisted) finishLoader();
      });
    })();
