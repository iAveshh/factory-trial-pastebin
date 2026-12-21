set -eu
cd portability/poly
python3 -m pip install -r requirements.txt
(cd go && go mod download)
(cd mvn && mvn -q -B test-compile)
(cd net && dotnet restore)
