import json
import resource
import subprocess
import sys
import time
from pathlib import Path


def normalize_output(value: str) -> str:
    stripped = value.strip()
    if not stripped:
        return ""
    return "\n".join(line.rstrip() for line in stripped.splitlines())


def write_result(job_dir: Path, payload: dict) -> None:
    (job_dir / "result.json").write_text(json.dumps(payload, indent=2), encoding="utf-8")


def run_program(binary_path: Path, input_data: str, time_limit_ms: int) -> dict:
    started = time.perf_counter()

    try:
        completed = subprocess.run(
            [str(binary_path)],
            input=input_data,
            capture_output=True,
            text=True,
            timeout=time_limit_ms / 1000,
            cwd=binary_path.parent,
        )
        runtime_ms = int((time.perf_counter() - started) * 1000)
        peak_rss_kb = resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss
        return {
            "timeout": False,
            "returncode": completed.returncode,
            "stdout": completed.stdout,
            "stderr": completed.stderr,
            "runtime_ms": runtime_ms,
            "memory_kb": peak_rss_kb,
        }
    except subprocess.TimeoutExpired as exc:
        peak_rss_kb = resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss
        return {
            "timeout": True,
            "returncode": None,
            "stdout": exc.stdout or "",
            "stderr": exc.stderr or "",
            "runtime_ms": time_limit_ms,
            "memory_kb": peak_rss_kb,
        }


def main() -> int:
    if len(sys.argv) != 2:
        return 1

    job_dir = Path(sys.argv[1])
    manifest = json.loads((job_dir / "manifest.json").read_text(encoding="utf-8"))
    source_path = job_dir / "main.cpp"
    binary_path = job_dir / "main"

    compile_result = subprocess.run(
        ["g++", "-std=c++17", "-O2", "-pipe", str(source_path), "-o", str(binary_path)],
        capture_output=True,
        text=True,
        timeout=10,
        cwd=job_dir,
    )

    if compile_result.returncode != 0:
        write_result(
            job_dir,
            {
                "status": "COMPILATION_ERROR",
                "runtime": None,
                "memory": None,
                "stdout": None,
                "stderr": compile_result.stderr,
                "compilerOutput": compile_result.stderr,
                "verdictMessage": "Compilation failed",
                "testResults": [],
            },
        )
        return 0

    time_limit_ms = int(manifest["timeLimitMs"])
    peak_memory_kb = 0

    if manifest["kind"] == "RUN":
        execution = run_program(binary_path, manifest.get("customInput") or "", time_limit_ms)
        peak_memory_kb = max(peak_memory_kb, execution["memory_kb"])

        if execution["timeout"]:
            status = "TLE"
            verdict = "Time limit exceeded"
        elif execution["returncode"] != 0:
            status = "ERROR"
            verdict = "Runtime error"
        else:
            status = "ACCEPTED"
            verdict = "Execution finished"

        write_result(
            job_dir,
            {
                "status": status,
                "runtime": execution["runtime_ms"],
                "memory": peak_memory_kb,
                "stdout": execution["stdout"],
                "stderr": execution["stderr"],
                "compilerOutput": compile_result.stderr or None,
                "verdictMessage": verdict,
                "testResults": [
                    {
                        "index": 1,
                        "passed": status == "ACCEPTED",
                        "runtimeMs": execution["runtime_ms"],
                        "isHidden": False,
                        "input": manifest.get("customInput") or "",
                        "actualOutput": execution["stdout"],
                    }
                ],
            },
        )
        return 0

    test_results = []

    for index, test_case in enumerate(manifest["testCases"], start=1):
        execution = run_program(binary_path, test_case["input"], time_limit_ms)
        peak_memory_kb = max(peak_memory_kb, execution["memory_kb"])
        normalized_actual = normalize_output(execution["stdout"])
        normalized_expected = normalize_output(test_case["output"])

        base_result = {
            "index": index,
            "passed": False,
            "runtimeMs": execution["runtime_ms"],
            "isHidden": bool(test_case["isHidden"]),
        }

        if not test_case["isHidden"]:
            base_result["input"] = test_case["input"]
            base_result["expectedOutput"] = test_case["output"]
            base_result["actualOutput"] = execution["stdout"]

        if execution["timeout"]:
            test_results.append(base_result)
            write_result(
                job_dir,
                {
                    "status": "TLE",
                    "runtime": execution["runtime_ms"],
                    "memory": peak_memory_kb,
                    "stdout": execution["stdout"],
                    "stderr": execution["stderr"],
                    "compilerOutput": compile_result.stderr or None,
                    "verdictMessage": f"Time limit exceeded on test case {index}",
                    "testResults": test_results,
                },
            )
            return 0

        if execution["returncode"] != 0:
            base_result["stderr"] = execution["stderr"]
            test_results.append(base_result)
            write_result(
                job_dir,
                {
                    "status": "ERROR",
                    "runtime": execution["runtime_ms"],
                    "memory": peak_memory_kb,
                    "stdout": execution["stdout"],
                    "stderr": execution["stderr"],
                    "compilerOutput": compile_result.stderr or None,
                    "verdictMessage": f"Runtime error on test case {index}",
                    "testResults": test_results,
                },
            )
            return 0

        if normalized_actual != normalized_expected:
            test_results.append(base_result)
            write_result(
                job_dir,
                {
                    "status": "WRONG_ANSWER",
                    "runtime": execution["runtime_ms"],
                    "memory": peak_memory_kb,
                    "stdout": execution["stdout"],
                    "stderr": execution["stderr"],
                    "compilerOutput": compile_result.stderr or None,
                    "verdictMessage": f"Wrong answer on test case {index}",
                    "testResults": test_results,
                },
            )
            return 0

        base_result["passed"] = True
        test_results.append(base_result)

    max_runtime = max((result["runtimeMs"] for result in test_results), default=0)
    write_result(
        job_dir,
        {
            "status": "ACCEPTED",
            "runtime": max_runtime,
            "memory": peak_memory_kb,
            "stdout": None,
            "stderr": None,
            "compilerOutput": compile_result.stderr or None,
            "verdictMessage": "Accepted",
            "testResults": test_results,
        },
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
