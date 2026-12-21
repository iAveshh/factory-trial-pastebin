set -eu
cd portability/poly
for t in python3 java go dotnet node; do echo "WHERE $t -> $(command -v $t)"; done
python3 --version; java -version 2>&1 | head -1; go version; echo "dotnet $(dotnet --version)"; echo "node $(node --version)"
python3 -m pytest -q
(cd go && go test ./...)
(cd mvn && mvn -q -B test && echo mvn ok)
(cd net && dotnet test)
