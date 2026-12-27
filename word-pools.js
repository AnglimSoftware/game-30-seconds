fetch("./word_lists_6000_clean.json")
  .then((response) => {
    if (!response.ok) throw new Error("Word lists could not be loaded.");
    return response.json();
  })
  .then((lists) => {
    const wordPools = [lists.level_1_easy, lists.level_2_medium, lists.level_3_challenging];
    if (wordPools.some((pool) => !Array.isArray(pool) || pool.length < 2 ||
        !pool.every((word) => typeof word === "string" && word.trim()))) {
      throw new Error("Word lists have an invalid format.");
    }
    window.wordPools = wordPools;
    const app = document.createElement("script");
    app.src = "./app.js";
    document.body.append(app);
  })
  .catch(() => {
    const message = document.querySelector("#setup-message");
    message.textContent = "Couldn’t load the word lists. Please reload when the game is online.";
    message.setAttribute("role", "alert");
  });
