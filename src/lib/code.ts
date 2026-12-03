import type { Lang } from './types'

export const langOptions: { value: Lang; label: string; short: string }[] = [
  { value: 'cpp', label: 'C++ 17', short: 'C++' },
  { value: 'python', label: 'Python 3.10', short: 'Python' },
  { value: 'java', label: 'Java 21', short: 'Java' },
  { value: 'javascript', label: 'JavaScript (Node)', short: 'JS' },
]

export const starterCode: Record<Lang, string> = {
  cpp: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    // TODO: 在这里实现你的解法

    return 0;
}`,
  python: `import sys

input = sys.stdin.readline

def main():
    # TODO: 在这里实现你的解法
    pass

if __name__ == "__main__":
    main()`,
  java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        // TODO: 在这里实现你的解法

        sc.close();
    }
}`,
  javascript: `const fs = require('fs');
const input = fs.readFileSync(0, 'utf8').trim().split('\\n');

// TODO: 在这里实现你的解法
`,
}

export function codeFilename(lang: Lang) {
  return `main.${lang === 'cpp' ? 'cpp' : lang === 'python' ? 'py' : lang === 'java' ? 'java' : 'js'}`
}