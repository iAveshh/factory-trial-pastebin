import humanize, sys
def test_a():
    assert humanize.intcomma(1000)=="1,000" and sys.version_info[:2]==(3,12)
