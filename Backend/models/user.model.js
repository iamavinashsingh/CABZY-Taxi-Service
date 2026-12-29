const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const userSchema = new mongoose.Schema({
    fullname: {
        firstname: {
            type: String,
            required: [true, 'Firstname is required'],
            trim: true,
            minlength: [3, 'Firstname should be at least 3 characters long'],
        },
        lastname: {
            type: String,
            required: [true, 'Lastname is required'],
            trim: true,
            minlength: [3, 'Lastname should be at least 3 characters long'],
        },
    },
    email: {
        type: String,
        required: [true, 'Email is required'],
        unique: true,
        lowercase: true,
        trim: true,
        minlength: [5, 'Email should be at least 5 characters long'],
        match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    password: {
        type: String,
        select: false,
        required: [true, 'Password is required'],
    },
    socketId: {
        type: String,
        default: null,
    },
}, {
    timestamps: true,
    toJSON: {
        transform(_doc, ret) {
            delete ret.password;
            delete ret.__v;
            return ret;
        },
    },
});

userSchema.methods.generateAuthToken = function () {
    return jwt.sign(
        { _id: this._id, role: 'user' },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
    );
};

userSchema.statics.hashPassword = async function (password) {
    return bcrypt.hash(password, 12);
};

userSchema.methods.comparePassword = async function (password) {
    return bcrypt.compare(password, this.password);
};

const userModel = mongoose.model('user', userSchema);

module.exports = userModel;
