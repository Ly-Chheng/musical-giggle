const express = require("express");
const bodyParser = require('body-parser');
const cors = require('cors');
const swaggerDocs = require("./swagger/swagger");
const postsRoute = require("./routes/posts");
const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/user");

const app = express();
app.use(cors());
app.use(bodyParser.json());

swaggerDocs(app);

app.use('/posts', postsRoute);
app.use('/auth', authRoutes);
app.use('/', userRoutes);


module.exports = app;
