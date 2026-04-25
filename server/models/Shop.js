// models/Shop.js
const mongoose = require('mongoose');

const shopSchema = new mongoose.Schema({
    name: String,
    category: String,
    rating: Number,
    products: Number,
    location: String,
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: { type: String, enum: ['approved', 'pending'], default: 'pending' },
    description: String,
    image: String
}, { timestamps: true });

module.exports = mongoose.model('Shop', shopSchema);