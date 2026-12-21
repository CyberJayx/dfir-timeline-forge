from core import parse_artefacts, build_graph, answer, sha256
SAMPLE="timestamp,type,actor,target,summary,location,source\n2026-12-01T08:00:00Z,chat,Amina,Yusuf,Hello,Lagos,export\n"
def test_parse(): assert parse_artefacts(SAMPLE)[0]["actor"]=="Amina"
def test_graph(): assert build_graph(parse_artefacts(SAMPLE))["edges"]
def test_answer(): assert answer([("Case","Payment confirmed at 10")],"payment confirmed")["citations"]
def test_hash(): assert len(sha256("x"))==64
