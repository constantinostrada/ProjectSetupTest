const { assert, expect } = require('chai');
const isEven = require('../../src/utils/isEven');

describe('isEven()', function() {
  it('should return true for integers divisible by 2', function() {
    assert(isEven(0));
    assert(isEven(2));
    assert(isEven(-2));
    expect(isEven(1)).to.be.false;
    expect(isEven(-1)).to.be.false;
  });

  it('should throw TypeError on NaN, Infinity, -Infinity', function() {
    expect(() => isEven(NaN)).to.throw(TypeError);
    expect(() => isEven(Infinity)).to.throw(TypeError);
    expect(() => isEven(-Infinity)).to.throw(TypeError);
  });
});
