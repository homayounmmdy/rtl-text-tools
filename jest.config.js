const nodeMajor = parseInt(process.versions.node.split(".")[0], 10);

module.exports = {
  preset: "ts-jest",
  testEnvironment: "jsdom",
  testMatch: ["**/__tests__/**/*.ts", "**/__tests__/**/*.tsx", "**/?(*.)+(spec|test).ts"],
  moduleNameMapper: {
    // Strip the .js suffix so Jest can resolve ./index.js -> ./index.ts
    "^(\\.{1,2}/.*)\\.js$": "$1",
  },
  // The MCP SDK requires Node.js 20+. On older Node versions only the core
  // library (which itself supports Node 18) is tested.
  testPathIgnorePatterns: ["/node_modules/"].concat(nodeMajor < 20 ? ["mcp-server\\.test\\.ts$"] : []),
};
