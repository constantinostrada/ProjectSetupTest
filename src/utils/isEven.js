function isEven(n) {
  if (!Number.isFinite(n)) {
    throw new TypeError('Input must be a finite number')
  }

  return n % 2 === 0
}

module.exports = isEven