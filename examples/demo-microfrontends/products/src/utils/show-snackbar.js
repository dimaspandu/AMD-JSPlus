export default function showSnackbar(message, type = "success") {
  let snackbar = document.getElementById("snackbar");
  if (!snackbar) {
    snackbar = document.createElement("div");
    snackbar.id = "snackbar";
    document.body.appendChild(snackbar);
  }

  snackbar.textContent = message;
  snackbar.className = `show ${type}`; // set type class: success / error

  setTimeout(() => {
    snackbar.className = "";
  }, 2000);
}