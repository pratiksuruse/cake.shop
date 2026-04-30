const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

// MongoDB connection
mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/cakiz')
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => console.log('⚠️ Demo mode (no MongoDB):', err.message));

// Schemas
const Order = mongoose.model('Order', new mongoose.Schema({
  name:String, phone:String, address:String, cakeType:String,
  price:Number, quantity:{type:Number,default:1}, deliveryDate:String,
  notes:String, payment:{type:String,default:'cod'}, status:{type:String,default:'new'},
  createdAt:{type:Date,default:Date.now}
}));

const Message = mongoose.model('Message', new mongoose.Schema({
  name:String, email:String, subject:String, message:String,
  createdAt:{type:Date,default:Date.now}
}));

const Visitor = mongoose.model('Visitor', new mongoose.Schema({
  ip:String, device:String, page:String,
  createdAt:{type:Date,default:Date.now}
}));

// Memory fallback
let mem = {orders:[],messages:[],visitors:[]}, uid=1;
const isDB = () => mongoose.connection.readyState === 1;
const getIP = req => req.headers['x-forwarded-for']?.split(',')[0] || req.socket?.remoteAddress || 'Unknown';

// ================= API ROUTES =================

// Orders
app.post('/api/orders', async (req,res) => {
  try {
    if(isDB()){
      const o=new Order(req.body);
      await o.save();
      res.status(201).json(o);
    } else {
      const o={...req.body,id:String(uid++),createdAt:new Date()};
      mem.orders.push(o);
      res.status(201).json(o);
    }
  } catch(e){ res.status(500).json({error:e.message}); }
});

app.get('/api/orders', async (req,res) => {
  try {
    res.json(isDB() ? await Order.find().sort({createdAt:-1}) : [...mem.orders].reverse());
  } catch(e){ res.status(500).json({error:e.message}); }
});

// 👉 INDEX.JS मधला route इथे merge केला
app.get('/', (req, res) => {
  res.send("Home working ✅");
});

app.get('/letter', (req, res) => {
  console.log("LETTER HIT ✅");
  res.send("Letter working ✅");
});

// Health check
app.get('/api/health', (req,res) => {
  res.json({status:'ok',db:isDB()?'connected':'demo'});
});

// Fallback route
app.use((req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// Server start (फक्त एकदाच)
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🎂 Cakiz running at http://localhost:${PORT}`);
});

