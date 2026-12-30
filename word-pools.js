const assetVersion = new URL(document.currentScript.src).search;

function showLoadError(text) {
  // The message lives on the setup screen, which may be hidden for a saved game.
  document.querySelector("#setup-screen").hidden = false;
  const message = document.querySelector("#setup-message");
  message.textContent = text;
  message.setAttribute("role", "alert");
}

if (window.location.protocol === "file:") {
  showLoadError("Open this game through a local web server. See the README for instructions.");
} else {
  fetch(`./word-sets.json${assetVersion}`)
    .then((response) => {
      if (!response.ok) throw new Error("Word sets could not be loaded.");
      return response.json();
    })
    .then((sets) => {
      const wordPools = [sets.level1, sets.level2, sets.level3];
      if (wordPools.some((pool) => !Array.isArray(pool) || pool.length < 2 ||
          !pool.every((word) => typeof word === "string" && word.trim()))) {
        throw new Error("Word sets have an invalid format.");
      }
      window.wordPools = wordPools;
      const app = document.createElement("script");
      app.src = `./app.js${assetVersion}`;
      document.body.append(app);
    })
    .catch((error) => {
      console.error("Couldn’t load the word sets.", error);
      showLoadError("Couldn’t load the word sets. Please check your connection and reload.");
    });
}
