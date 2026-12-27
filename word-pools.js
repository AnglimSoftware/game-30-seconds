const assetVersion = new URL(document.currentScript.src).search;

fetch(`./word-lists.json${assetVersion}`)
  .then((response) => {
    if (!response.ok) throw new Error("Word lists could not be loaded.");
    return response.json();
  })
  .then((lists) => {
    const wordPools = [lists.Easy, lists.Medium, lists.Challenging];
    if (wordPools.some((pool) => !Array.isArray(pool) || pool.length < 2 ||
        !pool.every((word) => typeof word === "string" && word.trim()))) {
      throw new Error("Word lists have an invalid format.");
    }
    window.wordPools = wordPools;
    const app = document.createElement("script");
    app.src = `./app.js${assetVersion}`;
    document.body.append(app);
  })
  .catch(() => {
    const message = document.querySelector("#setup-message");
    message.textContent = "Couldn’t load the word lists. Please reload when the game is online.";
    message.setAttribute("role", "alert");
  });
