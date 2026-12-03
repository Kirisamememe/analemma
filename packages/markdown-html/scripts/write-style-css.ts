import { styleCss } from "../src/style/style-css";

await Bun.write(`${import.meta.dir}/../style.css`, styleCss());
