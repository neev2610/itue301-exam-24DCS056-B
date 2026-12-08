require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const Hub = require("./models/Hub");
const Customer = require("./models/Customer");

const INITIAL_HUBS = [
  { name: "Ahmedabad Central Hub", city: "Ahmedabad", pincode: "380001", isOperational: true },
  { name: "Surat Diamond Hub", city: "Surat", pincode: "395003", isOperational: true },
  { name: "Vadodara Express Hub", city: "Vadodara", pincode: "390001", isOperational: true },
  { name: "Rajkot Maintenance Hub", city: "Rajkot", pincode: "360001", isOperational: false }
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB for seeding");

    // Upsert hubs by name so running seed multiple times stays clean
    for (const hubData of INITIAL_HUBS) {
      await Hub.findOneAndUpdate(
        { name: hubData.name },
        { $set: hubData },
        { upsert: true, new: true, runValidators: true }
      );
    }
    const hubs = await Hub.find().sort({ name: 1 });
    console.log(`Seeded ${hubs.length} hubs (including 1 non-operational hub).`);

    // Create agent account directly in DB with role: 'agent'
    const agentEmail = "agent@swiftparcel.in";
    const agentPasswordHash = await bcrypt.hash("Agent@123", 10);
    await Customer.findOneAndUpdate(
      { email: agentEmail },
      {
        $set: {
          name: "SwiftParcel Agent",
          email: agentEmail,
          password: agentPasswordHash,
          phone: "9876543210",
          role: "agent"
        }
      },
      { upsert: true, new: true, runValidators: true }
    );
    console.log("Seeded agent account: agent@swiftparcel.in / Agent@123 (role: agent)");

    // Create a sample customer account for quick testing
    const customerEmail = "neev@swiftparcel.in";
    const customerPasswordHash = await bcrypt.hash("Customer@123", 10);
    await Customer.findOneAndUpdate(
      { email: customerEmail },
      {
        $set: {
          name: "Neev (24DCS056)",
          email: customerEmail,
          password: customerPasswordHash,
          phone: "9123456780",
          role: "customer"
        }
      },
      { upsert: true, new: true, runValidators: true }
    );
    console.log("Seeded customer account: neev@swiftparcel.in / Customer@123 (role: customer)");

    await mongoose.disconnect();
    console.log("Seeding complete.");
  } catch (err) {
    console.error("Seed error:", err.message);
    process.exit(1);
  }
}

seed();
