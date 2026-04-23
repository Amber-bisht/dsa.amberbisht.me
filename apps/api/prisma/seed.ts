import { randomUUID } from "node:crypto";
import { PrismaClient, Difficulty } from "@prisma/client";

const prisma = new PrismaClient();

const starterCode = `class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        
    }
};`;

const driverCode = `
int main() {
    int n, target;
    if (!(cin >> n >> target)) return 0;
    vector<int> nums(n);
    for (int i = 0; i < n; i++) cin >> nums[i];
    Solution sol;
    vector<int> result = sol.twoSum(nums, target);
    if (result.size() == 2) {
        cout << result[0] << " " << result[1] << endl;
    } else {
        cout << "-1 -1" << endl;
    }
    return 0;
}
`;

async function main() {
  await prisma.problem.upsert({
    where: { slug: "two-sum" },
    update: {
      starterCode,
      driverCode,
      config: {
        parameters: [
          { name: "nums", type: "array", label: "nums" },
          { name: "target", type: "number", label: "target" }
        ]
      },
      description: "Given an array of integers and a target value, return the indices of two numbers such that they add up to the target.",
      testCases: {
        deleteMany: {},
        create: [
          {
            id: randomUUID(),
            input: "4 9\n2 7 11 15\n",
            output: "0 1\n",
            isHidden: false
          },
          {
            id: randomUUID(),
            input: "5 10\n8 1 2 7 11\n",
            output: "0 2\n",
            isHidden: true
          },
          {
            id: randomUUID(),
            input: "6 6\n3 3 4 5 1 2\n",
            output: "0 1\n",
            isHidden: true
          }
        ]
      }
    },
    create: {
      id: randomUUID(),
      title: "Two Sum",
      slug: "two-sum",
      description:
        "Given an array of integers and a target value, return the indices of two numbers such that they add up to the target.",
      constraints: "- 2 <= n <= 1e5\n- -1e9 <= nums[i] <= 1e9\n- -1e9 <= target <= 1e9",
      difficulty: Difficulty.EASY,
      tags: ["array", "hash-map"],
      examples: [
        {
          input: "nums = [2,7,11,15], target = 9",
          output: "[0,1]",
          explanation: "nums[0] + nums[1] == 9, we return [0, 1]."
        }
      ],
      starterCode,
      driverCode,
      config: {
        parameters: [
          { name: "nums", type: "array", label: "nums" },
          { name: "target", type: "number", label: "target" }
        ]
      },
      testCases: {
        create: [
          {
            id: randomUUID(),
            input: "4 9\n2 7 11 15\n",
            output: "0 1\n",
            isHidden: false
          },
          {
            id: randomUUID(),
            input: "5 10\n8 1 2 7 11\n",
            output: "0 2\n",
            isHidden: true
          },
          {
            id: randomUUID(),
            input: "6 6\n3 3 4 5 1 2\n",
            output: "0 1\n",
            isHidden: true
          }
        ]
      }
    }
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error("Seed failed", error);
    await prisma.$disconnect();
    process.exit(1);
  });

