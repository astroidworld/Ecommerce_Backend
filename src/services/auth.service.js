const bcrypt = require("bcryptjs");
const User = require("../models/user.model");
const { generateToken } = require("../utils/jwt.util");

const registerUser = async (data) => {
  const { firstName, lastName, email, password } = data;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new Error("User already exists");
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await User.create({
    firstName,
    lastName,
    email,
    password: hashedPassword
  });

  // Clear password from returned object
  user.password = undefined;

  const token = generateToken({ id: user._id, email: user.email,firstName: user.firstName,lastName : user.lastName  });

  return { user, token };
};

const loginUser = async (data) => {
  const { email, password } = data;

  const user = await User.findOne({ email }).select("+password");
  if (!user) throw new Error("Invalid credentials");

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) throw new Error("Invalid credentials");

  const token = generateToken({ id: user._id, email: user.email });

  return { user, token };
};

module.exports = { registerUser, loginUser };
