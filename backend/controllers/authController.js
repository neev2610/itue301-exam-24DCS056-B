const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const Customer = require("../models/Customer");

// Register a new customer (role is always forced to 'customer')
async function register(req, res, next) {
  try {
    const { name, email, password, phone } = req.body;

    if (!password || typeof password !== "string" || password.trim().length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password is required and must be at least 6 characters"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Ignore any role sent in req.body; public registration always creates a customer
    const customer = await Customer.create({
      name,
      email,
      password: hashedPassword,
      phone,
      role: "customer"
    });

    const token = jwt.sign(
      { id: customer._id, role: customer.role },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    return res.status(201).json({
      success: true,
      token,
      customer: {
        id: customer._id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        role: customer.role
      }
    });
  } catch (err) {
    next(err);
  }
}

// Login an existing customer or agent and return a 1-hour JWT
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required"
      });
    }

    // Explicitly include password because Customer schema sets select: false
    const customer = await Customer.findOne({
      email: email.toLowerCase().trim()
    }).select("+password");

    if (!customer) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    const isPasswordValid = await bcrypt.compare(password, customer.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    const token = jwt.sign(
      { id: customer._id, role: customer.role },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    return res.status(200).json({
      success: true,
      token,
      customer: {
        id: customer._id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        role: customer.role
      }
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login };
