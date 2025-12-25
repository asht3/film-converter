/**
 * Color matrix utilities for film processing
 * Implements color transformation operations
 */
class ColorMatrix {
  /**
   * Create a color matrix
   * @param {Array} matrix - 3x3 array
   */
  constructor(matrix = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1]
  ]) {
    if (!this.isValidMatrix(matrix)) {
      throw new Error('Invalid matrix format. Must be 3x3 array.');
    }
    this.matrix = matrix;
  }

  /**
   * Validate matrix format
   * @param {Array} matrix - Matrix to validate
   * @returns {boolean} - True if valid
   */
  isValidMatrix(matrix) {
    if (!Array.isArray(matrix) || matrix.length !== 3) return false;
    
    for (let row of matrix) {
      if (!Array.isArray(row) || row.length !== 3) return false;
      for (let val of row) {
        if (typeof val !== 'number' || isNaN(val)) return false;
      }
    }
    
    return true;
  }

  /**
   * Apply matrix to RGB color
   * @param {number} r - Red value (0-255)
   * @param {number} g - Green value (0-255)
   * @param {number} b - Blue value (0-255)
   * @returns {Array} - Transformed [r, g, b]
   */
  apply(r, g, b) {
    const result = [0, 0, 0];
    
    for (let i = 0; i < 3; i++) {
      result[i] = 
        this.matrix[i][0] * r +
        this.matrix[i][1] * g +
        this.matrix[i][2] * b;
      
      // Clamp to valid range
      result[i] = Math.max(0, Math.min(255, result[i]));
    }
    
    return result;
  }

  /**
   * Multiply two matrices
   * @param {ColorMatrix} other - Other matrix to multiply with
   * @returns {ColorMatrix} - Resulting matrix
   */
  multiply(other) {
    if (!(other instanceof ColorMatrix)) {
      throw new Error('Can only multiply with another ColorMatrix');
    }
    
    const result = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        for (let k = 0; k < 3; k++) {
          result[i][j] += this.matrix[i][k] * other.matrix[k][j];
        }
      }
    }
    
    return new ColorMatrix(result);
  }

  /**
   * Get identity matrix
   * @returns {ColorMatrix} - Identity matrix
   */
  static identity() {
    return new ColorMatrix();
  }

  /**
   * Create inversion matrix for color negatives
   * @param {number} strength - Inversion strength (0-1)
   * @returns {ColorMatrix} - Inversion matrix
   */
  static createInversionMatrix(strength = 1) {
    const inv = -strength;
    return new ColorMatrix([
      [inv, 0, 0],
      [0, inv, 0],
      [0, 0, inv]
    ]);
  }

  /**
   * Create white balance adjustment matrix
   * @param {number} rGain - Red channel gain
   * @param {number} gGain - Green channel gain
   * @param {number} bGain - Blue channel gain
   * @returns {ColorMatrix} - White balance matrix
   */
  static createWhiteBalanceMatrix(rGain, gGain, bGain) {
    return new ColorMatrix([
      [rGain, 0, 0],
      [0, gGain, 0],
      [0, 0, bGain]
    ]);
  }

  /**
   * Create saturation adjustment matrix
   * @param {number} saturation - Saturation factor (0-2)
   * @returns {ColorMatrix} - Saturation matrix
   */
  static createSaturationMatrix(saturation) {
    const s = saturation;
    const rw = 0.299;
    const gw = 0.587;
    const bw = 0.114;
    
    return new ColorMatrix([
      [(1 - s) * rw + s, (1 - s) * rw, (1 - s) * rw],
      [(1 - s) * gw, (1 - s) * gw + s, (1 - s) * gw],
      [(1 - s) * bw, (1 - s) * bw, (1 - s) * bw + s]
    ]);
  }

  /**
   * Serialize matrix to JSON
   * @returns {Array} - 3x3 array
   */
  toJSON() {
    return this.matrix;
  }

  /**
   * Create from JSON
   * @param {Array} matrix - 3x3 array
   * @returns {ColorMatrix} - New instance
   */
  static fromJSON(matrix) {
    return new ColorMatrix(matrix);
  }
}

module.exports = ColorMatrix;