// Module 6 diagram aggregator — Transactions and Concurrency.

const txn = require("./diagrams-txn.cjs");
const isolation = require("./diagrams-isolation.cjs");
const locks = require("./diagrams-locks.cjs");
const version = require("./diagrams-version.cjs");

module.exports = {
  ...txn,
  ...isolation,
  ...locks,
  ...version,
};
