import style from "./index.css";
import logo from "./assets/logo.svg";
import { greetings } from "./message.js";
import { getUser, updateUser } from "./services/rpc.js";

const styleElement = document.createElement("style");
styleElement.innerText = style;
document.head.appendChild(styleElement);

const figureElement = document.getElementById("logo");
figureElement.innerHTML = logo;

console.log(greetings); 
const user = getUser("vegeta");
updateUser(user, "power", 120000000000);