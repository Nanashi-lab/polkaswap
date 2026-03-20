// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @title Math - Math utility functions for PolkSwap
/// @notice Provides min and sqrt (Babylonian method) used by the AMM
library Math {
    function min(uint256 x, uint256 y) internal pure returns (uint256 z) {
        z = x < y ? x : y;
    }

    /// @notice Compute the square root using the Babylonian method
    function sqrt(uint256 y) internal pure returns (uint256 z) {
        if (y > 3) {
            z = y;
            uint256 x = y / 2 + 1;
            while (x < z) {
                z = x;
                x = (y / x + x) / 2;
            }
        } else if (y != 0) {
            z = 1;
        }
    }
}
