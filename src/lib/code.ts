import type { Lang } from './types'

export const langOptions: { value: Lang; label: string; short: string; enabled: boolean }[] = [
  { value: 'c', label: 'C (GCC)', short: 'C', enabled: true },
  { value: 'cpp', label: 'C++ 17（二期）', short: 'C++', enabled: false },
  { value: 'python', label: 'Python 3.10（二期）', short: 'Python', enabled: false },
  { value: 'java', label: 'Java 21（二期）', short: 'Java', enabled: false },
  { value: 'javascript', label: 'JavaScript（二期）', short: 'JS', enabled: false },
]

export const starterCode: Record<Lang, string> = {
  c: `#include <stdio.h>

int main(void) {
    // TODO: 在这里实现你的解法

    return 0;
}`,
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
  return `main.${lang === 'c' ? 'c' : lang === 'cpp' ? 'cpp' : lang === 'python' ? 'py' : lang === 'java' ? 'java' : 'js'}`
}