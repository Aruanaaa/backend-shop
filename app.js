const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');

const app = express();
const PORT = 3000;

// Middleware show request
app.use(express.json());
app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

// MongoDB connection
const mongoUrl = 'mongodb://127.0.0.1:27017'; 
const client = new MongoClient(mongoUrl);

let productsCollection;

async function connectDB() {
  try {
    await client.connect(); // подключаемся к монгодб серверу
    console.log("Connected to MongoDB");

    const db = client.db('shop'); // создаём и открываем БД 
    productsCollection = db.collection('products'); // создаём коллекцию products
  } catch (err) {
    console.error("Mongo connection error:", err);
  }
}
connectDB();

/* ROUTES */

// Home page
app.get('/', (req, res) => {
  res.send(`
    <h1>Week 6: Task 10</h1>
    <a href="/api/products">GET /api/products</a>
  `);
});

// GET all products WITH filter + sort + projection
app.get('/api/products', async (req, res) => {
  const { category, minPrice, sort, fields } = req.query;

  const filter = {};
  if (category) filter.category = category;
  if (minPrice) filter.price = { $gte: Number(minPrice) };

  let cursor = productsCollection.find(filter);

  if (fields) {
    const projection = {};
    fields.split(',').forEach(f => projection[f.trim()] = 1);
    cursor = cursor.project(projection);
  }

  if (sort === "price") {
    cursor = cursor.sort({ price: 1 });
  }

  const products = await cursor.toArray();
  res.json({ count: products.length, products });
});

// GET product by id
app.get('/api/products/:id', async (req, res) => {
  const { id } = req.params;

  if (!ObjectId.isValid(id)) {
    return res.status(400).json({ error: "Invalid ID format" });
  }

  const product = await productsCollection.findOne({ _id: new ObjectId(id) });

  if (!product) {
    return res.status(404).json({ error: "Product not found" });
  }

  res.json(product);
});

// POST create product
app.post('/api/products', async (req, res) => {
  const { name, price, category } = req.body;

  if (!name || !price || !category) {
    return res.status(400).json({ error: "Missing fields" });
  }

  const result = await productsCollection.insertOne({ name, price, category });

  res.status(201).json({
    message: "Product created",
    id: result.insertedId
  });
});

// 404
app.use((req, res) => {
  res.status(404).json({ error: "API endpoint not found" });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
