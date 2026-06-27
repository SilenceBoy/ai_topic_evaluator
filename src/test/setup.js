import "@testing-library/jest-dom/vitest";

if (!URL.createObjectURL) {
  URL.createObjectURL = () => "blob:test-object";
}

if (!URL.revokeObjectURL) {
  URL.revokeObjectURL = () => {};
}
