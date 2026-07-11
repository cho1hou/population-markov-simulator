// ==========================
// matrix.js
// Population Markov Simulator
// 범용 행렬 라이브러리
// ==========================


// ==========================
// 0행렬 생성
// ==========================
export function zeroMatrix(rows, cols) {

    return Array.from(
        { length: rows },
        () => new Array(cols).fill(0)
    );

}


// ==========================
// 행렬 복사
// ==========================
export function cloneMatrix(A) {

    return A.map(row => [...row]);

}


// ==========================
// 정사각행렬 여부
// ==========================
export function isSquare(A) {

    return A.length === A[0].length;

}


// ==========================
// 전치행렬
// ==========================
export function transpose(A) {

    const rows = A.length;
    const cols = A[0].length;

    const T = zeroMatrix(cols, rows);

    for (let i = 0; i < rows; i++) {

        for (let j = 0; j < cols; j++) {

            T[j][i] = A[i][j];

        }

    }

    return T;

}


// ==========================
// 행렬 × 벡터
// ==========================
export function multiplyMatrixVector(A, x) {

    const rows = A.length;
    const cols = A[0].length;

    const result = new Array(rows).fill(0);

    for (let i = 0; i < rows; i++) {

        let sum = 0;

        for (let j = 0; j < cols; j++) {

            sum += A[i][j] * x[j];

        }

        result[i] = sum;

    }

    return result;

}


// ==========================
// 행렬 × 행렬
// ==========================
export function multiplyMatrix(A, B) {

    const rows = A.length;
    const cols = B[0].length;
    const mid = B.length;

    const result = zeroMatrix(rows, cols);

    for (let i = 0; i < rows; i++) {

        for (let k = 0; k < mid; k++) {

            const aik = A[i][k];

            for (let j = 0; j < cols; j++) {

                result[i][j] += aik * B[k][j];

            }

        }

    }

    return result;

}


// ==========================
// 단위행렬
// ==========================
export function identity(n) {

    const I = zeroMatrix(n, n);

    for (let i = 0; i < n; i++) {

        I[i][i] = 1;

    }

    return I;

}


// ==========================
// 대각행렬 생성
// ==========================
export function diagonal(values) {

    const n = values.length;

    const D = zeroMatrix(n, n);

    for (let i = 0; i < n; i++) {

        D[i][i] = values[i];

    }

    return D;

}


// ==========================
// 행렬 거듭제곱
// ==========================
export function matrixPower(P, n) {

    if (!isSquare(P)) {

        throw new Error("정사각행렬만 거듭제곱할 수 있습니다.");

    }

    let result = identity(P.length);

    let base = cloneMatrix(P);

    while (n > 0) {

        if (n % 2 === 1) {

            result = multiplyMatrix(base, result);

        }

        base = multiplyMatrix(base, base);

        n = Math.floor(n / 2);

    }

    return result;

}


// ==========================
// 각 열의 합
// ==========================
export function columnSums(A) {

    const rows = A.length;
    const cols = A[0].length;

    const sums = new Array(cols).fill(0);

    for (let j = 0; j < cols; j++) {

        for (let i = 0; i < rows; i++) {

            sums[j] += A[i][j];

        }

    }

    return sums;

}


// ==========================
// 열합을 1로 정규화
// (마르코프 전이행렬 검사용)
// ==========================
export function normalizeColumns(A) {

    const B = cloneMatrix(A);

    const sums = columnSums(B);

    for (let j = 0; j < B[0].length; j++) {

        if (sums[j] === 0) continue;

        for (let i = 0; i < B.length; i++) {

            B[i][j] /= sums[j];

        }

    }

    return B;

}


// ==========================
// Kronecker Product
// 블록행렬 생성 핵심
// ==========================
export function kronecker(A, B) {

    const aRows = A.length;
    const aCols = A[0].length;

    const bRows = B.length;
    const bCols = B[0].length;

    const result = zeroMatrix(
        aRows * bRows,
        aCols * bCols
    );

    for (let i = 0; i < aRows; i++) {

        for (let j = 0; j < aCols; j++) {

            const value = A[i][j];

            for (let r = 0; r < bRows; r++) {

                for (let c = 0; c < bCols; c++) {

                    result[
                        i * bRows + r
                    ][
                        j * bCols + c
                    ] = value * B[r][c];

                }

            }

        }

    }

    return result;

}