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
inst(){ :; }
for p in py go rs mvn net; do git -C $p add -A; git -C $p commit -qm init; inst $p; done
# second round: more package managers, and pinned versions
cp -r py uvp; rm -rf uvp/.git uvp/requirements.txt uvp/factory.yaml uvp/.github uvp/.factory uvp/.claude; printf '[project]\nname="x"\nversion="0.1.0"\nrequires-python=">=3.10"\ndependencies=["humanize"]\n[dependency-groups]\ndev=["pytest"]\n[tool.pytest.ini_options]\npythonpath=["."]\n' > uvp/pyproject.toml; (cd uvp && pipx run uv lock); g uvp
mkdir poe; cp -r uvp/api poe/; printf '[tool.poetry]\nname="x"\nversion="0.1.0"\ndescription=""\nauthors=[]\npackage-mode=false\n[tool.poetry.dependencies]\npython=">=3.10,<4.0"\nhumanize="*"\n[tool.poetry.group.dev.dependencies]\npytest="*"\n[tool.pytest.ini_options]\npythonpath=["."]\n' > poe/pyproject.toml; (cd poe && pipx run poetry lock); g poe
mkdir -p rb/spec; g rb; printf 'source "https://rubygems.org"\ngem "rspec"\n' > rb/Gemfile; echo 'RSpec.describe("a"){ it("b"){ expect(1).to eq(1) } }' > rb/spec/a_spec.rb
cp -r py py312; rm -rf py312/.git py312/factory.yaml; g py312; echo 3.12 > py312/.python-version
mkdir -p src1/src/pk src1/tests; g src1; printf '[build-system]\nrequires=["setuptools"]\nbuild-backend="setuptools.build_meta"\n[project]\nname="pk"\nversion="0.1.0"\ndependencies=["pytest"]\n' > src1/pyproject.toml; echo 'def f(): return 1' > src1/src/pk/__init__.py; printf 'from pk import f\ndef test_f(): assert f()==1\n' > src1/tests/test_f.py; printf '*.egg-info\n__pycache__\n' > src1/.gitignore
mkdir y4; g y4; printf '{"name":"y4","version":"1.0.0","packageManager":"yarn@4.6.0","scripts":{"test":"node -e \\"require(\x27is-odd\x27)(3)||process.exit(1)\\""},"dependencies":{"is-odd":"3.0.1"}}' > y4/package.json; echo 'nodeLinker: node-modules' > y4/.yarnrc.yml; printf 'node_modules\n.yarn\n' > y4/.gitignore; (cd y4 && touch yarn.lock && YARN_ENABLE_IMMUTABLE_INSTALLS=false npx --yes corepack yarn install >/dev/null 2>&1; wc -l yarn.lock)
for t in uv poetry pipx yarn bundle composer gradle; do echo "$t -> $(command -v $t)"; done
ALL="src1 y4 uvp poe net"
for p in $ALL; do git -C $p add -A; git -C $p commit -qm more; done
inst(){ node "$F" install --harness claude-code --target "$1" --client "Probe $1" --default-branch trunk 2>&1 | grep -E "guessed|rror"; }
for p in $ALL; do rm -f $p/factory.yaml; inst $p; sed -i "s|^reviewers: .*|reviewers: [someone]|; s|command: 'echo.*|command: 'true'|" $p/factory.yaml; sed -n "/^stack:/,/^codeHost/p" $p/factory.yaml | grep -v "^codeHost"; done
N=$(readlink -f "$(command -v node)"); G=$(readlink -f "$(command -v git)"); H=$(readlink -f "$(command -v gh)")
FULL=$PATH; echo "runner PATH: $FULL"; for t in python3 go cargo mvn java dotnet; do echo "$t -> $(command -v $t)"; done
TP=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:$(dirname "$N")
for p in $ALL; do
  echo "================ $p"; inst $p; cd "$B/$p"
  node .factory/factory.mjs validate-config
  python3 - <<'P' > "$B/$p.deps.sh"
import yaml
for s in yaml.safe_load(open(".github/workflows/factory.yml"))["jobs"]["run"]["steps"]:
    if s.get("id") == "deps": print(s["run"])
P
  export FACTORY_NODE=$N FACTORY_GIT=$G FACTORY_GH=$H FACTORY_TRUSTED_PATH=$TP FACTORY_TOOL_SUMS="$(sha256sum -- "$H" "$G" "$N" | cut -d' ' -f1 | tr '\n' ' ')"
  export FACTORY_STACK_HOME=$HOME FACTORY_STACK_PATH="$(if [ $p = py312 ]; then echo "$PY312DIR:"; fi)$TP:$HOME/.local/bin:$HOME/.cargo/bin"
  bash "$B/$p.deps.sh" > "$B/$p.out" 2>&1; echo "RESULT $p deps rc=$?"; tail -n 5 "$B/$p.out"; echo "LEFT $p: $(git ls-files --others --exclude-standard | tr "\n" " ")"
  E=$(mktemp -d); mkdir "$E/issue-1"; echo '{"tier":"low"}' > "$E/issue-1/meta.json"
  t0=$SECONDS; PATH=$TP "$N" .factory/factory.mjs run-tests --change issue-1 --evidence-dir "$E" --config factory.yaml; echo "RESULT $p tests rc=$? in $((SECONDS-t0))s"
  tail -n 10 "$E/issue-1/test-output.txt"; cd "$B"
done
exit 0
