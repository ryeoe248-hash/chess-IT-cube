const input1 = document.getElementById("player1");
const input2 = document.getElementById("player2");
const startbtn = document.getElementById("startbtn");

input1.value = localStorage.getItem("player1") || "";
input2.value = localStorage.getItem("player2") || "";

startbtn.addEventListener("click", () => {
  const name1 = input1.value.trim();
  const name2 = input2.value.trim();

  if (!name1 || !name2) {
    alert("Введите имена двух игроков!");
    return;
  }

  localStorage.setItem("player1", name1);
  localStorage.setItem("player2", name2);

  location.href = "/pages/game.html";
});
