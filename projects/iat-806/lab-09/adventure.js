let story;
//relay the story to anything with the "output id"
document.querySelector("#output").textContent = story;

//when the player clicks on the send button
document.querySelector("#send").addEventListener("click", async () => {
  //take the value from the input box with the id "action"
  const action = document.querySelector("#action").value;
  //set the output to the
  const output = document.querySelector("#output");

  //construct the prompt with the current stats, the story thus far, and the newest action
  const prompt = `
  You are the narrator of an text adventure taking place at Simon Fraser University Surrey Campus. The adventure revolves around extraterrestrial life that has placed the player in a simulation.
  The player's name is ${player.name} and their character statistics are:
  Strength: ${player.strength}
  Agility: ${player.agility}
  Dexterity: ${player.dexterity}
  Wisdom: ${player.wisdom}
  Knowledge: ${player.knowledge}
  Luck: ${player.luck}

  Here is the story so far:
  ${story}
  The player does this:
  ${action}
  Write what happens next in two or three sentences. Only write the story. Change the actions based on the statistics. The lowest level is 0, and the highest is 20.
  `;

  //whilst the prompt is loading display the story with thinking... under it
  output.textContent = story + "\n\nThinking...";
  //fetch the response on the prompt
  let next = await chat(prompt);

  //Set the story to the initial story, the player's action, and the response
  story = story + "\n\n> " + action + "\n\n" + next;
  output.textContent = `${player.name}

Strength: ${player.strength}
Agility: ${player.agility}
Dexterity: ${player.dexterity}
Wisdom: ${player.wisdom}
Knowledge: ${player.knowledge}
Luck: ${player.luck}

${story}`;

  //empty the input box
  document.querySelector("#action").value = "";
});

//set the amount of points that the player is allowed to distribute
const STARTING_POINTS = 20;

//Make a player object with stats and a name
const player = {
  name: "",
  strength: 0,
  agility: 0,
  dexterity: 0,
  wisdom: 0,
  knowledge: 0,
  luck: 0,
};

//set a variable to the starting point and allow the player to edit the values
let remainingPoints = STARTING_POINTS;
let characterLocked = false;

//display these attributes as statistics that have a nummerical value that can be in- and decreased
const stats = [
  "strength",
  "agility",
  "dexterity",
  "wisdom",
  "knowledge",
  "luck",
];

//reads out the values set by the HTML objects
const characterSheet = document.getElementById("characterSheet");
const remainingDisplay = document.getElementById("remaining");
const startButton = document.getElementById("startGame");

function buildCharacterSheet() {
  //For every stat
  stats.forEach((stat) => {
    const row = document.createElement("div");
    //ad a value surrounded by a + and - button that in- and decreases the value
    row.innerHTML = `
      <button onclick="changeStat('${stat}', -1)">
        -
      </button>

      <span id="${stat}-value">
        ${player[stat]}
      </span>

      <button onclick="changeStat('${stat}', 1)">
        +
      </button>

      <strong>${stat}</strong>
    `;
    //append the row to the character sheet
    characterSheet.appendChild(row);
  });
  //update the displayed values
  updateDisplay();
}

function changeStat(stat, amount) {
  //don't run if the character has already been locked
  if (characterLocked) return;

  //if the stat change is positive and there are points remaining to distribute
  if (amount > 0 && remainingPoints > 0) {
    player[stat]++;
    remainingPoints--;
  }

  //if the stat change is negative and there are points remaining to distribute
  if (amount < 0 && player[stat] > 0) {
    player[stat]--;
    remainingPoints++;
  }

  updateDisplay();
}

function updateDisplay() {
  //for every stat display the current value
  stats.forEach((stat) => {
    document.getElementById(`${stat}-value`).textContent = player[stat];
  });

  //display the remaining points
  remainingDisplay.textContent = remainingPoints;

  //as long as there are points to be distributed disable the Start Adventure button
  startButton.disabled = remainingPoints !== 0;
}

buildCharacterSheet();

//When the start button is clicked
startButton.addEventListener("click", () => {
  //set the player name to the entered name
  player.name = document.getElementById("name").value.trim();

  //if the player has not entered a name, return a pop-up that tells the player to enter a name
  if (!player.name) {
    alert("Please enter a character name.");
    return;
  }

  //lock the character
  characterLocked = true;

  //unlock the action bar and the send button
  document.getElementById("action").disabled = false;
  document.getElementById("send").disabled = false;

  //set the story to an initial story state
  story = `${player.name} wakes up in room 3620. They must have fallen asleep in class, because everyone has left. Outside looms a thick fog. Even though no one is here, they feel a presence.`;

  //relay the initial story to anyting with the "output" id
  document.getElementById("output").textContent = story;
});
