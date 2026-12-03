import { themeCss } from "../src/theme-css";

await Bun.write(`${import.meta.dir}/../theme.css`, themeCss());
