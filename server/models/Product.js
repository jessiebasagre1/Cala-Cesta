// models/Product.js
const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    name: String,
    price: Number,
    category: String,
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop' },
    stock: Number,
    image: String,
    description: String
}, { timestamps: true });

module.exports = mongoose.model('Product', productSchema);