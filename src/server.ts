import app from "./app.js";
import { env } from "./config/env";
import { initDb } from './config/db';

const PORT = env.PORT;

const main = async () => {
  initDb();
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
};

main();
