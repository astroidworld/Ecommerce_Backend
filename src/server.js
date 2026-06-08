require("dotenv").config({ override: false });
const app = require("./app");
const connectDB = require("./config/db");

const PORT = process.env.PORT || 5000;

connectDB();

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`✅ Swagger docs are available at: \x1b[34mhttp://localhost:${PORT}/api-docs\x1b[0m`);
});
