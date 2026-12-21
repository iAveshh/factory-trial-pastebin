#!/usr/bin/env bash
# Throwaway probe: does a non-Node project work by changing factory.yaml alone? Runs the rendered deps step and the trusted run-tests.
set -uo pipefail
B=$RUNNER_TEMP/port; mkdir -p "$B"; cd "$B"
F=$GITHUB_WORKSPACE/factory/dist/factory.mjs
g(){ git -C "$1" init -q -b trunk; git -C "$1" config user.email t@example.com; git -C "$1" config user.name t; }
mkdir -p py/api/tests; g py; echo 'def slug(s): return s.lower().replace(" ","-")' > py/api/slug.py; touch py/api/__init__.py
printf 'from api.slug import slug\nimport humanize\ndef test_a(): assert slug("A B")=="a-b" and humanize.intcomma(1000)=="1,000"\n' > py/api/tests/test_slug.py; printf 'pytest\nhumanize\n' > py/requirements.txt
mkdir go; g go; printf 'module example.com/x\n\ngo 1.21\n\nrequire github.com/google/uuid v1.6.0\n' > go/go.mod
printf 'package x\nimport "github.com/google/uuid"\nfunc ID() string { return uuid.NewString() }\n' > go/x.go; printf 'package x\nimport "testing"\nfunc TestID(t *testing.T){ if len(ID())!=36 { t.Fatal() } }\n' > go/x_test.go; (cd go && go mod tidy >/dev/null 2>&1)
mkdir -p rs/src; g rs; printf '[package]\nname="x"\nversion="0.1.0"\nedition="2021"\n[dependencies]\nitoa="1"\n' > rs/Cargo.toml; printf 'pub fn n(i:u32)->String{itoa::Buffer::new().format(i).to_string()}\n#[test]\nfn t(){assert_eq!(n(4),"4");}\n' > rs/src/lib.rs; echo target > rs/.gitignore
mkdir -p mvn/src/main/java mvn/src/test/java; g mvn; echo target > mvn/.gitignore
cat > mvn/pom.xml <<'P'
<project xmlns="http://maven.apache.org/POM/4.0.0"><modelVersion>4.0.0</modelVersion><groupId>e</groupId><artifactId>x</artifactId><version>1</version>
<properties><maven.compiler.source>17</maven.compiler.source><maven.compiler.target>17</maven.compiler.target><project.build.sourceEncoding>UTF-8</project.build.sourceEncoding></properties>
<dependencies><dependency><groupId>junit</groupId><artifactId>junit</artifactId><version>4.13.2</version><scope>test</scope></dependency></dependencies></project>
P
echo 'public class A { static int f(){return 1;} }' > mvn/src/main/java/A.java
echo 'import org.junit.*; public class ATest { @Test public void t(){Assert.assertEquals(1,A.f());} }' > mvn/src/test/java/ATest.java
mkdir net; (cd net && dotnet new xunit -n T -o . >/dev/null 2>&1); g net; printf 'bin\nobj\n' > net/.gitignore
setc(){ sed -i "s|language: typescript.*|language: $2|; s|testCommand: npm test.*|testCommand: $3|; s|installCommand: npm ci|installCommand: $4|; s|^reviewers: .*|reviewers: [someone]|" "$1/factory.yaml"; }
inst(){ node "$F" install --harness claude-code --target "$1" --client "Probe $1" --default-branch trunk >/dev/null 2>&1; }
for p in py go rs mvn net; do git -C $p add -A; git -C $p commit -qm init; inst $p; done
setc py python "python3 -m pytest -q" "python3 -m pip install -q -r requirements.txt"
setc go go "go test ./..." "go mod download"
setc rs rust "cargo test -q" "cargo fetch"
setc mvn java "mvn -q -B test" "mvn -q -B dependency:go-offline"
setc net csharp "dotnet test --nologo" "dotnet restore"
N=$(readlink -f "$(command -v node)"); G=$(readlink -f "$(command -v git)"); H=$(readlink -f "$(command -v gh)")
FULL=$PATH; echo "runner PATH: $FULL"; for t in python3 go cargo mvn java dotnet; do echo "$t -> $(command -v $t)"; done
TP=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:$(dirname "$N")
for p in py go rs mvn net; do
  echo "================ $p"; inst $p; cd "$B/$p"
  node .factory/factory.mjs validate-config
  python3 - <<'P' > "$B/$p.deps.sh"
import yaml
for s in yaml.safe_load(open(".github/workflows/factory.yml"))["jobs"]["run"]["steps"]:
    if s.get("id") == "deps": print(s["run"])
P
  export FACTORY_NODE=$N FACTORY_GIT=$G FACTORY_GH=$H FACTORY_TRUSTED_PATH=$TP FACTORY_TOOL_SUMS="$(sha256sum -- "$H" "$G" "$N" | cut -d' ' -f1 | tr '\n' ' ')"
  bash "$B/$p.deps.sh" > "$B/$p.out" 2>&1; echo "RESULT $p deps rc=$?"; tail -n 5 "$B/$p.out"
  E=$(mktemp -d); mkdir "$E/issue-1"; echo '{"tier":"low"}' > "$E/issue-1/meta.json"
  t0=$SECONDS; PATH=$TP "$N" .factory/factory.mjs run-tests --change issue-1 --evidence-dir "$E" --config factory.yaml; echo "RESULT $p tests rc=$? in $((SECONDS-t0))s"
  tail -n 10 "$E/issue-1/test-output.txt"; cd "$B"
done
exit 0
