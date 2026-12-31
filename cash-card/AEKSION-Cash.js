// AEKSION Cash (version 4: a button for the trip you are on). Made from cash-card/ in the AEKSION repo: do not edit this copy.
// Shows the cash card and writes each payment into payments.txt (iCloud Drive, Shortcuts folder).
// Without internet everything still works. With internet it only asks AEKSION: is the card on, Pakistan or the UAE, your own words, and the trips you have now or next.
const page = [
"<!DOCTYPE html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"",
"width=device-width,initial-scale=1,viewport-fit=cover,maximum-scale=1\"><meta name=\"color-s",
"cheme\" content=\"light dark\"><title>AEKSION Cash</title><style>@font-face{font-family:'Inte",
"r';font-weight:100 900;src:url(data:font/woff2;base64,d09GMgABAAAAADJ0ABUAAAAAeIQAADICAAEA",
"AAAAAAAAAAAAAAAAAAAAAAAAAAAAGn8b6UwcKj9IVkFSgU8/TVZBUlQGYD9TVEFUdicaAIE2LzwRCArAWLU2MLEmAT",
"YCJAODGAuBTgAEIAWFDgcgDAcbpHAVjNuPuB1Ar/giaBTBxoEgAT/yKGqkIuUY/39J0MYIwbZDq69ChHirrVujbttD",
"WpMYKE4mQlGy0UZ9fNA4EREGBj6wu2pmJUQI7Eb3go597/lT94y3+hRRUkRJke4q+SiycJam+vgXtmPU11h8a/xm3w",
"JRHn6ek4JtYKMjNPZJLsTzOv1+zpVkyxREh8hx7CCh47cE5VaAXCFUgBVSuyX+r+H5bf4fA20M1Dlnok6/zkxCQUDF",
"BHPoxEQbdYgBWJi5sWprRi+crp7Laywezt5z5fZdFQ/ZsN+b2d3b73G41lx3XbhWmrqgCQqhCAojCPE1HpRqM586fU",
"F6q3OmDFP2bJFJXvY//mnw+CvFDQHmqCr9VBvohEUPvnIvAiUiSCeDfKnJVNOw9C51Vd2SLMseoqUjoCR6ilK35yj+",
"ECv/DDFFjI5oyEQaatP/Jg0xQgS1oBZCgFjrX0xPtqK3smLH8x5Nra9P7F6d713Cd4bvMk4AuHWU7MAHAslaktVd+7",
"qVJ6StvAE5KREheVEtJDezrSVA/kBvr+c3efd+dyCTJaNBAWGIg+GoZvX/f63Sdp27uwHs3QCAahVhAdhG8/s19ab6",
"9l+iOllA/oU9EwJQOVGECsgBGRHh1+nIqhaqZSRJkf/TWbbzj9AOykFt8vzehBV4PWCdok2VohuNvSuNISfryNaRfS",
"jvbjGmROs95vKuClCFONqDjLNXTICpIu7TFElXpmyTDqhoYqN0zUCKdiLZYJpof/zud5M/55sQ9C3daQ4pzaWQo4gB",
"Y4i40aZ7fL29ffWe/5xdkCYPBhcGD5qfwmBQGBQGheWnMCgM3mshNDEav5yPohM5RIFaol4D0aOXEOAmIMHR0KoVQf",
"wp8vJXAUS70x2wvKhoumHZjuf5QRjFSZoXZaWRcWFIU9m1eqPVIVlJNVy+JcCp0TL9cPfgJClXLg0dkn8jtHVA/t21",
"8DH5dID1lxByfVB3tkLHRGDNBJfxIEMh7UbFtm0txfx4Z6sl5nWCQs9t+9bsZXg7WEZWex+EXz8O32rvD75DIAMrVG",
"FIUTrhbbR0oaBc82N0xWDc2K7pf8h4FE9TXOWmezJUFqKQ0OhsTA5OLm4eESJFiRYnXoJESZKlyOCVI1+BQj5+FQKC",
"qjRpN2LWvCXLxFy9LElEmaoJYLmytDJbpyBjjuq5o9UBc49bX6perloTlXbfnjDWcNgh5hxacJa5wkTwakIJtsNHQD",
"jwUGC9F5AkwGrU2uyYoKLXME0ca9KJxgO/fMBlh2UtZGDCcqO31om9Efh86FwFwpDeQA9vcVw/Uy3EgQmP9l7Cj8Cb",
"7OLSYEIUJvoyOU0GXjCIoSo0DuitCwLk+dWFggKCWQVDPa3TAj5hMEkmk+Ex7aRg0dPtgElxmWShxsNb8ZzUz2L0dP",
"IGHII9OD70G6zNTYhkB0OXPQr6GGBIBGCEMScsTImSwHwdLKlORFKgcIatrUF56GeYCV8kLNh0AFz4CJnyMQdvs7ft",
"PeAIgPHu9vBkcwihcbCumZgBo5vBvp7102SUavrynYK9cI+8f+MkJrEeeIsrf+kXN1H0DP4F922eyfMEzORut8KhS+",
"3m7wLXfvGtosRIHtozweREL9p7XIJ9+gS9KnjjCZ4a7mLj1YYOTg14CENTxjhV2PO9hrMc6daJOXtlbzipe9oOMxPu",
"Kb2DohVPsWeY8ft1HHV2ppflPM/bQQgK6N3RqQs8XVSXmSgnpmbiB+OGi1Rc4IwYI6eK4m/irMueLcWTa4zwRVpDLh",
"suKMYLV/hWobnhfn79sSTj6LYeZXpfpBryw/UV+qZucQ+1LyucPFm+ntw7g861jzEq81zIxIugjk+L4bYpBEGvtC4V",
"9WWlWHHJXT7SZU2K8ow2tpVpPdP4IrtadkaMNpgf/tSsPm1qylXK5WR2JmrAazr71Kyc0vqYLMJc1iysAhQ5/Z2OOU",
"t2capwB2kwyR5Oc9SgN7YD5jd3y7j6hO523aXn/epixhQKGZzcT4SJUwlT+WnGXcAb4UHkuQ7kn57FePvuSjK9/M4o",
"y0L/DY/eqIvVuPGOzIUh98Fa+COWd2NVeHL3XG+c9YMu3nxIqQTtsKwBBTHjvSch/OQcPdFqn1giXwN9X9+Mt9Kcgz",
"tn/nZu9RN1tlzX7NEuerb/xNdM1/mQ2j4r7XkmoXwhNNgGr8w0G+BGg9s60w1td+TL68FnbyLn5gvdqT2kKoqZDA3K",
"stESPnnqtZci3IIcYEwPWzQI4hdoct1PzyjSHnddAV3mTm/63lanLt+UmT6oblTQ1jAsgKp4iGbb7OKBqVI5z7ic4h",
"OQoPSQ1PSUvOvVVvnwH26dG5AgPeTIdIxluvv2wIefIs6Dw2bBsZ0+Ia46lms9m/JB1oM28auUKJGm+9XeN5SPRjqt",
"W+SPO+7PA+43hLpoS6XKcOkec8XZPveOJM2venJmSYnZt7zz7KSdJ8Zu6/mw1uW9Y7/ZXrpV5nwAle1ap6G3bJvA90",
"nM0/e5/cqXXvp68btTtrZsdW+AzOgsC7Ufj/rKg1joqky/1YqyU7AYx5xSbafcMCaxT2YpTZFNxnKud49bS5KE4+gz",
"jZvyK3JbEx9hjLAsWDvlpHz3y/1anY9y5bfKlgrSPvHnQW4B59K4m2ryUG6BKvl0NAn1PWyU5fKHW/RU+V5apb1MTl",
"5Vn7oTd6HVh85dTtxj/0+dnJfUCBK+ml2S4rr8tEfTfcxc7uGtt7i3czv0fvT/+tvKrx7jvtwZ6QdMHtYTFBaPlee6",
"bdagl4vbIJclwmJSvcvRa+0UlEKcTLikANmLovOnlBOHBXf924EbR7Mgl1TpTBrgQcaWMMxyGFayFgruGWY4oM5Jvw",
"fTrJ6Cpw0XD/lRwQubSoQq/OjwuJ2Q3J8OffWvsOKKRFUlEtDdsx5I9TRrXam5/08oDiIH5KuTo0GjGi3a1Ok0oNGQ",
"UZ3Gzeq1YMmIFavGCbHKLko0jaFUDCFsYsURQpNDEy9BLptEHnlckugABJSLpHMAcMggdDqASJm8sjiZIpQwZfMpkg",
"IK+QEEFCoCUCFVGrr9SfkgKEUZBYobL90raFQA3FQdkn1JNIQLGRDMBoFL2l8sSiqbaBHSuMSwE6psYqwvPAAy/ENT",
"rGr/3kmSOTlEyuKQIo9XEShTCLxK5AOAYnHiS5+UDkrlyqGDTHqJXoLVJfl5C2PlKGBbgukYKuCAhkzoAAoRyIAfkS",
"hHLOzIRhbSEEAJimEiDkXIRR5Sa2XB62S3i2fgf6dYb9sQ7hq3lMvfIbTh7VSEK91RfWEfntLynkSsWnWaNBdr2N68",
"07AR4yZMmmI0b/nFZxnqYP4SXPfMQ6awY6/UL7pWl4bkZWhp/aqZLYDL9zsOtmuqt2wDbHdz8PaOc+c5n7P8fwKswf",
"xA+B+sGSnuyPGicQIT0OolluKefxHNJwpM0mttRwKnNJeQ7fDL6ppqy7TVVtv2FR71jYbNepOyFxWBwbQjL7mtt1QS",
"R7DIozYd1h0y2UCyMXU2ATZjaEUbBzjnDuuaO41H48plD1ctq9JrLTu2FotBOmF7bZuHEC9KV7QEdnO3sb935Cg7vu",
"p9l78SNW239Zy3Vg7L/f8VYG12URSTu55t96yH6ouLTNnHYYBP0PtuGDr5iNMvCxl+XYj+jU9j8L0E5pLGn4aRhO57",
"RaJotv9Cq/9Sc4lFvM6HuJqKH4x58B+VoGRo0VzGDmbfgrJgKMWbtvJ9d2py2760Z+tLheTvsqR4UHqTeF9fPod5tt",
"nU8atCIlbVW+JErGxr/fgqLYyFuAdfkHD/xsa8C+mIZKyv2NVoxI7TFppwIBrxSPMyP6tGMQ8nTQyHiCeMKuGU/8hh",
"xieyI0gb3QBcXLQFmU/DpI9Vf6E7zqI4sVjZIZoHssmgm1Fb4FFjuDiJ8Buw0GAQ4MlngUYD+cuAUgw+uJCEaOQgEY",
"XwIgUJiIEH8XDXnKFlxvIK/Pc1HZqvkGLEe5m2Sbo/oMdKcWBLI8O7rFaV7gszBC1D/lLLRR0MJ+mfbvXDS6pp2Y7r",
"+WEUp1m+WFb1dndwdHz6wEMfBB14k8eDulBMGo3mnvbK0KyHOc1R62DUvcOMwFBstIxLvH5fkdekSRcTZUPSJdWkxr",
"sYkhU4firzbOiP8LY77WDKmiy8z0hdDLZcdCNymig2ljSgDW2RyVD5n/1Ci9eHxnNAnh1vnngY17SXuzthapqhQ301",
"otfQ+58RgsHY0e8D3GUdTX1zJI9NYzTQa+pA0/hG40eGJnibrpfm9f8xYf7OltFfTz9vQABeEZEweepxjC9TSj04Pb",
"9MHHHxjd2wiCBfovS7CBrFKUE2n3oCVNSJAEIgO+ITme2/M0Oju3KyoFEv926DZJtaef2LA4Cp3tDVIVlJpkb1pcTe",
"uodeyigaXbk6reat2nOZq7xUGnj51WuzYM2+yz0+rias6wBr3PoSrBOIOOAH9QBaAWzqMGFQjTXtxnXptmrRpFFThk",
"ybMWfBvE4DeozotWLZuj7D+i0REEURcTSmjt4noJ3IRS0SEoQbdqZO6tROqxVSucgqbEfhI+N1cJyByL29mQejoGIS",
"okTVpjgNoCKhHFBTggX4dpUL0BA+RawEGECN5ABxSqWPHsIvcFZDLDcSDTD9WEBucwwRMGxSEALbCITBPagbCtMp03",
"ceyvrU2FT6vo3RU3MnsyHUnNLQqAdBkEtPj2aXJ3yo4Me6wCNQNg70lRzuWhoaSCTK7QOZIei+1CcI6DTj3jYaHgLD",
"EAnFPoaNO3OsYHDZ2JrC+tDnuC9UGT0gcE91auCAWEBI2KHUbp/qYbVbJwtrahMWdSR80wL5nx+WapLq5lB0cMAZ2a",
"xEowHHGZdtBeqf/wpO/0+oybDxwEm4bYvckFSETjxhoctncyNIuWnWlHZSpmg2Q1EXkaHCaMI85yqgB/vUqseenKcM",
"Jwoy5fYH+gtPu5AB52zHtJV0uZdaPhqTs9XkuSWKwnNd8Xy+mIuUZGZv9K0Gs6ytcNMEshJvH2TWV22lb2V2sVGk9t",
"1jgqUsku+LUA1uP/cNRQllmeL4vpNAIs0jRR1l54T0ZMAug7OxtEsJw8pmNE5sbA3+uCHr2kDSZzIwrOxtYjZoltY0",
"pK3+BkUhMRCKDYR2MYtuoXuBsq1QW6XnzG/l21o8XHDTN9NdPHRWyirFaMq0VJafjQqO8GddbENbpMLMyHbSOxwNtu",
"RAh2aKLwjp+jiRrTyeBjZhzcsqHZHeGwnIcIpvMamuJ4utbajuSe5tSnFu6Y5YLpdguBu40CwByxf4AgBt8SY9O4Kn",
"tqE6Aw7q/PSU1ooz05UHamwGRwZX0thTljKRFJDChby1uLnmDqTkpglRbcanq1sVOc+5xMnVSo8Igwd6ktxj91LvQq",
"e2+4Mpk5j5hCJllUNJuHxOtXcgGj93a9UoXZ4fVzQMs0CanjtKDWxzg6a0dOFW0J8C23Fe0MzKWjjTTw7lz0f9VOf9",
"duKuoFBWUpYxOKjMuUprWm29vB+7iaEWYJpTlcJfM805KnEM7NY2zVW2AFt0tJfxXvWM9aV/fb1ygQdEP0vaygH3Yh",
"/5ppgnisHaVx7uDhgPfuvKOIMOekyCC0OGtW/ijGMik/6m1IkdjAOfvWjvoGfv3uxMJDYJfx4pe09Bn/V48LllNJyg",
"XvDoTAZ51gFxMeBZd7/f4oFT4Cdcmr6x4xSOq72I5gwpOPgZ3caooRUyMkAiPrn4XPTX4goUG3QberrmRF/R0zeba2",
"v8icG19mYBmi81TdefqoLbnmzdk3yeCHLF2X/SK8ohq0Ik1Mes0j3cy5Ppq7wGMQBTpaVKfg847n8BZ/BVUn1Y/HyN",
"Y3X4zefa/QSnL4rGBtIMRWRDaOsWPJykqjvwIQLAamKujpKmUtI4I71ZpcPTyDBDGZoESKlQg5IoHgD1RqDUkTCO9D",
"hFtcuAXG65ivZdFFFzJZ9R6HLxQNza3+7t7JKPD2m22zSoMJgtFDHLKDJHcy9kvY4508KNptlXa8sRXYg8jM6HeWfw",
"sBkn5uDcEOqWYjG9PJLlzHiYUK7v7Zw39WZWz+daynn/LVE8BiA9aBDDQJ0D3EclLgyUW/2O9qBt2NQhW9tEe9Gos6",
"a6fakhpAhgQzSVSvNMiUNaEn4XWPnZ6BlC6no3oa/K+m56sf5KttfMraf8VbSjlJrdjCquSl4FZwAMMjz2MCGuL22/",
"R1GWj6eSAkm0NjTyODOTMbSU1BM6jT1enR9JwDN5nuHefabeeU64JK9IDrvMClgBlSmL4W7q9vtuqsXIVO4Dj5M8xp",
"hyzqY8Hp8S511oiOf+w2V+GxzM+Xa3iIMv2BtPwqfK414qpiYMn+A/IoDKjDuxF5YL0z/19ab9/3nhKdYdvtDp8jmf",
"rVfnfdED2nYQgEEbnhC8g4sztyabp5tn7810fVCOzUwss6ZZKcAqQ+Ufy7GL1DfbXVSz0SnWI/zpYsagUvJrBBqXGE",
"1k7yUW3eFkfxsczP46yy1l9UfH9LMvnJ/0uTR5XHlXa9jyRu5a7ma48GbHWgdQb01AYoR49OfNs6DNYA6nhMHwx8VB",
"rus+//kG4Ks3LEnRJUkcF48TD5Cs0TU9uqb/HoRiQWLp1v0/ntb1GJ2q6GU2gMFPiZf6qwSFLCCZhny9khnLKb3ifq",
"X+wQUVsZDA7PlaR5qLcETrRBsBVglBMD+0r944dxGBQE4jgpCbe7PN6iwO7fJR0fSeJVpshQz9qknqIw5O4PJ8OwzD",
"NKWCpc6KNVr7/wdgkJQOc7cR2qcksgubbyCeKn1VvGnfHmClqzJlOdxD3X7vnOXI1JT5SHDeb1NkPnz9IedOUfa3wW",
"EQahzuXY42NJj9NRHxpxe1rk1O5rOqqqznm0XdqVMhaXxv95KgYPfiCmK6OoApgDsr/wpmPalfPddPP7H36bpc0nIz",
"5yqFDzYzuxun89PK3VE5OBCVx8f+vzQ58fjvtOOgQ/3c56SqGQn+poR/eFKjDSWqyZmSQsCQAovs/VW6LYYt713r5F",
"Vd32a0dW4xSsdEc1/IxJ1N54SXOhBiUF5UaoF1XYMhXqnNlRNNrosr4t38kgFgZ+AzZTMPAQy+CWBw8GU4IFvZ9EEA",
"bVyLCz18Kiwz42RYyOG4a5uQoOmDTCUg6w1BX5T13XSiAlVtJy1srvsraUcpnXL7qoeDwO3dOOiDPJOKIOtd0O2GU5",
"EKVL1u/QsqZPk56g/5AaoKWf8CsluBaqBA1ek2uKBElmdSd3bHQZLwOaZGgtnHXY226tXG77SZ8GkmcDDU97uEnDaX",
"njG0wLnEWUX9tnprHeUWb467YyiGLNE/a9BMkdmhH3EINafcMb1lQXEIu/qZDkIDkEE8mV3PzX3x9YZJRMNkfIMpSe",
"W5NNKGFwAK24yDLlviM2odcKpEmsRVUdrfst9hNHDChpTd4kxQJUZJXBON/jkD7qkzLpHp7WlRhLwCrw59slSMbD78",
"pJEEyoJCM/ciJu5D4z4/sDOk1+aNOMR4tuuUBQW1s18udMqGUwKKbf/XF87BeTAx9RNYZQrcT7rpSbyhK87Zzt5rvz",
"64qhrH9SRE2Cj3LgIYJDSRs8ZHFHkmlUP8PJHhwYOiUNXoeDQvAX05PQ3dw407QONFY7pysrF9PDpIUjv6qp4n1tXD",
"E39VfzSkfR87OJit4vPI6qIZHm0TvMcmrpSBvpySjO4rTYqzpWh62JqRBA+tEGRKATuk0wzYqFbMVR0UHRzOE5njly",
"cWeXpFIOVMhAAGLfYq6xMjOJ624zQuHduXnYPp4kZHHeDGoXvS0jGXeQkgR+3M+1quSE9XEey/JkH0ZffassD5DnL+",
"aZl4uwSUoCCEtr8kzLMpJINJPlrrT3OnIwl4/QeWGpSikkkCMN2gDVwckPekvUiMrG7HhXrQVEOsL396rU/G+ZKug/",
"gx3hUMO1UHO0JFYfGZVmHcoyzec4QtnlLkHl8K5ed/7O9n/5nnlydwPQiRSMXhJ2nNpZMbYQ08GpeKOZ2VibnAjaId",
"4MViLianYk4XR4D01jYhgEHPy7UsW8cqS7MuRtHGq28JL+UV8tNIOWiPfNBCE9KAtC1t6SzIDOw85pu974o+2cPfF9",
"BY8oajT6S+aRo2oQEMEgIYtFGj0H5Y/BLYBYOc5ldv3GOYqNIuGj2vzJXIbm3bXa6pGpHM6cCE0I9T9l/g7AiFGQV0",
"Co7uZBfvce/Z6/Cs5DC3REf3tICRvnbTIBGlXeicLkRFzUlSO/J63EnIHTka28R7unhigrH4Uga6j5GM7qcXH1cy9Y",
"hBeNtB8wkgARaHlZdWpqLwLpVcgBa+wGpwqyeFAXLzYR1xi+UGUh5e1Dk1ViC/ES20hUE57YjOhBjVQGVowENS3ycP",
"5ZFBOgcM1PImcawKRMwDEzVqYdABRmGou70Pzk9xwuQwsr2TFZveOhXIybuEYxSqBc6YkBJC6RF5AShHf88IlQGjQ8",
"jW1pz4bMGDUGBkQBugDZyUFjp71GGUDtrs7TX1kzHqOCeoA4ryWZeiaBNVWupF/FTvbLcgNNPKQEnVsn2CD+Y1Ymnb",
"QrZBog2kmYDdkzBw9BMn7O2KGqhUFadtsR9oJLj90Tymq9np9nc1hWIh68GeJNe/awI9rUMuW5Ss/FpVhbZUuaJCMD",
"pqeAYRYKbsv/es0XEVfP2+AE7DTeDC0exvhbM2QeROY684Ey+vTrsg7uynk+wzA/yvre9sAn1bjXHxRjivVpvA9neg",
"tNGuv6wuXB6LR3jtCtBoofc1kmT52OCpmWALGSSuPBfasd/1wmIO8l3DbQPgoKAt7LeM1/Xwk9j/y4RcB5FzQJLN8l",
"+ay/iJQd6C6Pk4wAv+uEOUT0PdXZ+HQn5nx4nCge4bCfXlpN+DQ6S/tBOI873/DA16//aAyYI50Np/QmIyB0Q2cW9A",
"w5nvMr4BCYV2TKy3Z3Kuk49fDhqV4/9vReG9Zxk1dYvpeVfzAl0Pd0xXVetbygmmQTGi/XVCxYhY3n/iGHIUz8Y/tM",
"zFJ4Xg7Z1Rj0rgjHMCC51xSV44t7h0Rx9Cga1vlKiHUIxVPrISX1UPpWeOphZVd2Vry8bAq6O9mmn5/KntdJCpN2qs",
"/61JYf8dSC7rxlG9MJFgg2cABgEaovpZEndMPOcFmRiT6+BFKfElVYWF+9bx/UI9+ealj7UCPzhMs8yPSY03OgTFXy",
"IUleEHUxpL1rZ4oAkRewMvOLkfcf+Gr1nz44cpJaUPEotHFHJX1MJLsxmphzj+2xdkaenhNRbk4scFBUt19bzNrTLB",
"NUpZELkmhOpdVRpAQadYBlDN0tyDfGrKKeC6cZmY3Pb00qxxmSQoQQjeJ5dPsmjkY3wGBS6VoVE2yspiDyzGV1c+ic",
"8fyGLxR1M0pALhFQy/YzQWf/J98uHRyDI3YhrJ1zeX70ENcVXfHDKJkMZ3ixggZTpjGTg8KiHL0ccHRH9H4HEoBtMZ",
"xKmUP0jkjSseXFOJLM1NSe3kBHy4ILs/Pazayq94rjB/qbae9/J1uUAkBlz3Ehzfr/zgBtmi6fHDFOYjdKpVANU8DR",
"XgW11GoQaXB/rWUKneVSWBwEOl7Wlq9hgz2qe6Ipfq/v9LA2eMvMzR1GBfW/L/TIjW9lZ0aooD1jTI6YfLUWJIfivh",
"UER85JELYVnM06FhrZGeVjmh9Eum/wa44JOxHug4poMP9YQXt5x0Jed2A/pWZGGJljfpCRHcE4qIff5EPPENihLk7l",
"5AoYNI+M4B7rRCuXUzjYoxwhqHMQPRzpGx1u6OsWaYaHHvZbFS9sDdSDb/dkxGf25+2qUY5wVfPJIerBAPhYRgwo8W",
"uEs7jY1lkkh5j0mHUwOdvJtLreWTzYMGHxctFk8Bihp1lGFpJcttdvZOCfQ+DJHyskmYuFMrpVMFcwBSA5KeXf3PAG",
"zlWT9gquGsa+VZAXXFmflRsdnzGdbtieHHjFP6uBFpeZJOutFhXmeMdeYOpRwzagXWHRlQTlRcfmb54X6EEXUPOEiw",
"IjK4xRXzj+bBF9fWvXSinSQr0nl9KUeN7wvbM+azD8SyjW1le3nPfJaEg86Bd8hJVJ7JBtFx2VCGdcfmV/SokR7T6S",
"GYfwjA/om21Uj2+3fs0BeLbOrbHQrvOYQpEW5k7j2ZqfWE3FUfz3Q8qBtCrJHS8KiJYpaP8PavNFQlP72Snx9dipuQ",
"Ce/pcHQhO+N89mtPdZQGvT43+DuhqxsePzYdvbt/KFr92jV1+mhA+x6Wgaz9iY1m4+7dHfRIJtGuOT3Dicu0D/bP8H",
"MpCwyzbk+JANcV4qA+BRxkh6nT6mVo9rpZ1Y2os6UColmrL2lPH9i3qK4t8e2mHw8IIf1Auun2dCC5XFdMA+eutl0F",
"MvqVIYR3pwkAXlKpTljb8cAe7k6huMnewe5uahRw8etZ18aF9dvYFG3GbcwqIF3+NguZX72LYWsX3MWuZz3Bk7vT56",
"adM6eKVxEQ9j+/+ZxcP/5sHJy6JMLxP1npHUBgu/jjZRb2uuCogDohygk4Uenj712A8sGYDex1JPiDSDA42QmB5gLe",
"1se2aNactVjLp5e24MItMFMNtxI561+tVEXHv7Yko+BxeStw1q9WsUocv2oxRVGXaU4vD8bVBpMp+Bp+8AF6WbBnDa",
"WK4GrKVJuJTnQU2d0hzpvgEudORjnTsesvYvjrdNsBuFhsebBHJBhXexoxlejjLDQMGnYFoPrp/YzJWrUJUMyRdvL3",
"tncA5uQU4O1g32dqqI1ygc3WX3JQXuQPADDeZTce2UR5rP79V19PTznqp6CtUuCRqKLkdFZr1T42GxoTYrwODoaESy",
"HvFnCL+f8y1oYHzKetshkOSOH/2rhh0alaxFw3cUXWu8mwtOy3Ubmrv08pWwoBgkV/Fr83/PoXLkm3kBs84HnfeeeL",
"yCYpCftIkfoYjvkUU3kZpVJVdR7Nu7lKH6xntyVYi123d9CEI3LQhEM4hRFcwzyWXN6n+3mBX/QZ/xpYWAQ2kqMu+m",
"I6RfJK86RkQ57N+YLXWVF1uDbqVydN6phO74Lu6TXiGE46U5hDLmvYweO8wCu8xUd8ytf8JViHXIVXmLI0qWk90ILG",
"QP4xOBesDyYAgFfaV///mwLJBklkPC2KSQIeoOv1Pz71otD7/HVoseJvJV94jHfuCeu3CJqVVB7HAyHOkVx0hZw3dp",
"TwQHRhDAibPIoBTOPGCls1LC44ccMykHondI3Hwf9QT++HOjeXLsWBh3yLleGE8kiz2kiSxW+1WBe63WCHZyHAOnrG",
"LhIHZ7ZOgBGRmGQACXelTF7IMlkv/wuM0DH84LZ3nRk8P+NH12NAGuCtZKT+1SzT2NAmSQJQoxc2tg5EvxOwFpH9Bm",
"f1dTT4l9ESzzO3lddOAPQkMtCfvHcw4iN24PDavj/eaahoNKpr9GPc2xUx0c0frLayiUMZPcoBR5TBRO51JPqNAcfR",
"X2tQZk6DUJ4A7aRcswnSbJn3j4ChSy7PNefuWoWSOH7em30eMwq70q/THyx8b700Vnhd5E4v/ejYjy51HNhPIJa6Bg",
"BAR+kUlG45wS7irVg3dEtTJhVEV8QGwIjsVc0ejmzI0SAjhJtUPBSKAbVJlShS+su9bf67rRMFl6fyt3MvHIEdGZVE",
"q77WIK9MsefSNRxrWQjUd9sszfp7lyYO3gEe6A+k308Qra3FK6uoa+zRgMvJKygjpnC4L18+T9ZOanmRZ+mRz5YW+0",
"xMzawsraxtTAUY8Yox4BI4IVlIsTE1tQvhYKIcXCqRPXLs8uzGu3fr90dOHeG12unRh5vda7d7jh6ZfXATi2trlgtL",
"qysrS8vCZ9qXicmSsZ62gam5hVUUJBeKBqWSuUmRZLJPdH7caYl087Gu3q6unnOdTZzg6anifxcn9+kvCrHHMISU+D",
"fhbUz4TVxxH3rePkUgVZQyVXFx8KuALcpKFbx5OMWGh2+AqhXKRGCN2KISfBeSRjUZOXHxnVXoQStodcfCAsjzSpT/",
"Rtb6EpAyJvnl3cbc7XZ9EeVbBpxtdZiLq+ivVXHfJiWepI6Os4isrIRlkgkEzicXz45AVD16oKkDlOt+4rxcWTWkyq",
"SHbF7m8ERgMLGQLJkriu9svbEwpxdT0DE+7igmurPUf9anW9mUblu/4jFkyagBj1fpsEwtyhQKYDTi3FyJ40W9hlrC",
"DUtHV3lGMP3cHWUGx7Ur2GMLBhyjaYEZS6POoa2gCwHQEWb4QmJxIf/LwXNew74M2vt07D0RFF3CNDiWFv5FG+Vmif",
"2bRJGhsEltkef7WHAuow1fK5BNGohPbDJZeslOi0wRZOfy8+vgAXLNbyfkdIqfvPMpBjwwzMp+jkmazXNVMyxn75qs",
"arqFEyRJ//MN+brCC0zs+vaD4JRc6/tbxwpFKcdvfbQhd/Jx8/c7f1BU889bxTfg+NkvtqDd19Z1VRY0ReLYv1+id4",
"/8j6R4VbPdZLF4CjxADu7/DW6d9xVaEBgl7LFBeV9jgQ6oVyoLbQC4QX8pmsilL+vc1V2Nmkzf+D4ATskBlsx1XVbX",
"GXRIwM4m5M8NG8U/AS2KFo/5NDtdvf7CaV0dPv58UYCYHOvwFxdIYa5mx8ct7t7clBZlMi581K+fG7bPI04UWYMCI4",
"WJQVjp4n8q56w5nGYhBH+CqsBKmzKFg4ExcrdNu6VyyAOOljmHW1muhZJCKkOEfBePjjMsWXBdHtuJ3QwZyzJuGHS7",
"hJppO6jzC4XJRmGgR0TAPrLZVeVq9Q/Te5TVbpt7pi26349Y0MnGio165hnAkLFcNEQlY56mouMOlI35RGScNYILat",
"6uceDBZFd5miraOvAoD7Q9NAPf+q1gxALZVB5CVqqICDWePen6BgXonbSADPH6amazXQDaTYKYgNhgY3bLSej7ror1",
"UXzhoelRzZ+KwwHL0fSF4BcUx/TJLeBvd4DpuadVR7lyRiSDJUJYuXyF2FaM+0LkGducCfx3EKdCGO3IPHEaYhH5CP",
"oDVVMs7H8+/Ox/ObWYeI1nJaK6pS1xRxRuDCjJAmrNOLrrUt/Pg6Ax6rQeAuBwSf53mRQ02AKGDoUCCDtbB+Oma4tg",
"3HNCz9adbCf3A5jkIEHgrCsnrsr1L40zg6y+2OA94sLSE2jdShy2n3NSTZLdoWy4Qc+f6EEEs5jpXY3t1vKGWVkTsU",
"RDoytPUdEhzvVz5Ed6TppUVm76pN4KOQB/rzIsHNRA+oWSfHNDkmKWSI/by9UyqddbQ/9WL24R4hXwCLwSQ2jhMpRi",
"I9VeBRMagmroXdO5CjGbbhxn6VKbCGwAEhtfB2p3jHM39BfNJkBsE9yaEpfskmXs48ALStP0UFL+63FIHlz8p+OPF8",
"AlRpx1G7y+hp843PYJiE+lWACetL2Ze6V6jaBwVZcH9ebw+PD09MTQpV6ntPkGXegS48KVAKTktidWXFaYWdwTfILP",
"ctekF8qsrlMSbvYa1W2x1s/cnak3YH+capr8QJ4pJpNwQDYxMrTl5eGcpQzwNePe7G2oPJKpMMv48zXyKYM3ZWtlqa",
"u63ejLMnbGhYPWkit9PQDCozPtfb+kDbfkrrg9irpgwPFUW3dLrsWtU2sVpsEGr0i+MO9an2Xsh0Ec24rq5LOBXL/l",
"eaVmrETflafOtrqHUXhBGIwGkWFezzRpMKMeF/HiqdjJnZV4VV6MdFstoFtctNhIMhX41EdUXVowXKjgvdKxdNXyM+",
"3iZTTR1B52oydi0icomkDW8ICAO1U2nfgV+9mkWZmXLo224gTyZ/5UY4+VUZ/P23B3guxwQFxi5rZJdF93uEnhKD3a",
"XgazMAePiK2Qmnq7nRq3nEiTMVthtD9xSm35yLusSCIv8Cx98ex+kOEktzKbZe2sgHueK+MOvCMLDIFNWs30Cs9xDI",
"0h9vzFvZdQ1252WF7WzTnwfgledQ3LsoO0KYf55g+1/PTjFlEt/zv98bflKnEu+GYuDMM9q8mSMG50RuGj3W7z/w3T",
"cWtN5KQKROTg4d/g5j4OZsxa4RuUjjemrCLezlW5BHWz4BfHXQIuzAG9wgxN4gR++eLhh+/JROoudpzMlcfSJLGZPT",
"JvZQ7LOlnRsF300IXiWI8nNSqy7+fSbJP6/POKAgRy+OHvEATOyctpGhXen1u2bBVcSl0tq/UgrF9OIa0SbYMWcnM7",
"ExnHXfMF4W1xklofsVIrGa13qsPDsm6gQLXCaQ/9d7XacbZ4gAvhPhhc3P3PvnBVIVDJ5f/9115xLs29MIsjS6XMg0",
"FPdZzfcMrIpP0caolGPv10mgKenPYJHkl0mW7N4yEAQdP8wrXyxJ1qknRruSwqeEuyaHcCy75XBgLemQk0GrkrREvG",
"jiyRKOMsin8aPpss+yXKrqb5eQiPJGASbVIDQTCzGRfLRC/QBG3F4MwW2/MPs0VDaI/HNRQGGbaYYSoDr4NWjw6gfn",
"DngHj3TlnXN5HW13DAIYSHG/XX16u80p+wa5s/dXgJHfY8VbuRuiKFZK1S0eR4O/yXdDVVXddMNutVXUkx04AlgZ7s",
"CYLqp8QsAtbPWVG/JeCNWs22xyauUdn1huLn2ly+jOTehMpBWcOUrC7/6emuEK/Xq2W52R3uamDJjBnlLp7VKTksd+",
"5CPyrJjBX1VtPi4x2RDiH5L/G6khWaCYlh1YSGw4cNrJurFOolD3odPbUQ+TDBYNHpeIut+haQ5LDZWg2H+evSZ9o7",
"WjiHKDYMRdJhtvRpFhcVaX3G+Q6kfdUDbOWWtW7nbpd6XrWdqz1f0yKb0o+OKhMpgnxTlfjnZpHrcqnIK1orUVGVmj",
"NwNlOtGbQdrd+pOSj8eLCorNUoCu+A2nAQ2c69pUMhia6b7kxXZNUinsjxWlDUhtwVMTh3VCwwpnxQ5EKRwSM6twYM",
"Y2yIp0ybw+1MPYuDAkGLldF8EZdab9H4sU4cikDD0B4LWtvfw2e9rUbHO/4ZT69ei5HoxmSke0bXcRb/l/00xioLJQ",
"WlU50pQnK68rixpdmjO5ZXIXUzYjcxk5Z0DpyXaTDNoXDE7qy0btKybrsebfN4UlStlKekCrN1KMNITVb8QnaWx66b",
"yHc9O9KzBmYAxfzt0QzvUuvNkq0oAccECK+jrBg7iktbybKFHHjZiQzRdeR5vqxs81q63t7JBCEY5TFiq+VqG1ExSO",
"uq8UYegwPqyqaSUsjEERdn8SMiKMNIxkPBsjiOkpyPZVSwBdgdjmW543aYUAss/TcPC0PJYUXOSBYEh5aUhBl7gJWf",
"aOL2CJyoWVdSs0dhiFwhNHCBZHwzFe5MFuVqw2vCHdw7lMjoORJXm/JqsNcOPM7fj7YOf2sKSujZFmCvnOjxdBCfnp",
"2d3mf5k4Lp+zH58Y5e8paKk25yJMPAiQJUpMYHzecu12BD+vV6T9rSzMQUH9yeOH8SVLRqlY4cZ7+TZb97kv2dInix",
"IjinQYEjRww8L7DNyqnXw5TffaRQaOt1rWrCwYM2PwcqssZjHHbRP/TrdXzDoTiI9krqg+yII7z0Y22a98jBtYkdg5",
"KkPSZ8fsq2rh44BZzEJIX07CkznGamo+hhoIscPVFGu0Mz6kzTDg/LLFWSMdVQVd0q6grPrYZSrFouYtmWaYqKJctL",
"cpEl4IgGz3TLi7NCYjwMEj/wFcWvMLpQTqLkCEGQcaSJc95qifoWnLopB/FUNChOiv2+qMlkSbv0J/phhe3FKkWiUY",
"mSElFFEqjNqOdt1a4VZOrgU7qKSf0tN+ZwL/enAimb/bl0WXyEw+lFCKblPI9rx//5DyzIOnlgla3HU8dolOv2/l0D",
"45COEJdjcERAXVYbU45+rqO7OciXPJ/f9zH4IPSLezG2XR+8HqTiaAPRNa0veyXzFvlallmkEnC6Qg4WPPTZx7JpDr",
"SdAC/UjlNYEq6vQC/V9JTR8wBccJijfUFRVUXxgwBNFndZ/f3qtYba9+8S0L21vxvmI5LeD43Ohb5hq/tH4qXeR3Em",
"Z7vrTkNHbu78BUbTZqevHT547eLYP9FGEYhp4qeqIw2do8BbbFA0cdKhhBIE1bQATatP/Zpk2mxmW2gWYcE/NV2TpU",
"lQU9gxMdewCnj4IV02sZoKY7Qi3VgHrwCS5Ce8pmF9RThIWuA8KnzEx/J4Q8zTRabEB7GSFeAhcqTuN8EFpxq5c+xh",
"GZ0Nn3O3yX0hYkdQ/URbzTZLJ/7TmJ9Uqk0fC3X5CEaYr47vazup88iMRXl9pLjq2PZWHYRk0rSg23aQuxIFAdN4Gt",
"8T2fDGMFoWxbDHZLOHM4ohjsL0I2PJbF7tYTKM2VN549O5QJ1u0HCXxALyhdrt3pnq43yyZlCW6IefU6YxgksQR24f",
"hn5nd9l+vHrnFawFAEBw8J4yb700WV1Z3ValBYCfn/NvAPxxcqCtyqh050/TEwCNAiB4H5UT/3R1eIFZG4Aq2wMtBK",
"NLcGB4dLyQOW6FXJ9zNjKDn+jz8DQvHzI3uGKXc9j0zS3klSFThlTYyyxeGk3tDyfz4y0NH7IiQXAcVjOaRKbr4l5t",
"ou9o6UetwnQ0UNGkieufI/9IS4pzKanlWgxw9TyLcNjcQ6luXwhhKtshUw+1fqznmDhaz06+xUl1PccLh/h+SV+R2n",
"0zcdYCWenb6oY44YEm1OeCUYaz3mR+SFOy5XC2muk83B2N5Uf/OFBhri27lbu+EJ7CF31pysjPjHPGH0vSBlyfjh5K",
"nk/bJ4llKlcOfDhTTpZGCE8TfoYv4S3Vh9ogtJ/I3cS1c8eT7HcX4CVSI+xKArbNc/IiBgHSmsuL9Cqe64647w2IC6",
"cb4kqEu+KaRU/EdSkhHjdUhzazJYOCG0RwxzGA4ODL4pWiojxexYzb4rWS4iir4+AX4624483npg1nfMDDiVOXCtmz",
"Y1eYV4BfhWpek2PYKvc5Fi5ZSNloUXti35YNZqHNhcB257Uh57wKOYmy01HveuXK7djz3vEF63w2nDhSDklg5zJuL9",
"LqRVHZeNHfjgsOrQmp5ONPMdsQ2itT3TTXojU22DorG4ybMOSrN/CuWVZZumsJqUvzSk97FM7tCTtuVlzQ8opgM01H",
"ztlQPP6mPRccmYCjQrsTHbdJlEecCifRDWsFrwmtvcyWCpXVvfuEqXd6PMfumoJJNM7t/13uVf1y/P31Qq8FAA==) ",
"format('woff2')}@font-face{font-family:'Playfair Display';font-weight:400 900;src:url(data",
":font/woff2;base64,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",
"xrDnkG5uUraOUK+bdOFtC0L3GQDH++9I43Ak=) format('woff2')}*{box-sizing:border-box;-webkit-tap",
"-highlight-color:transparent}html,body{margin:0;height:100%}\nbody{background:#040B18;color",
":#F4F6FA;font-family:Inter,system-ui,sans-serif;display:flex;justify-content:center;touch-",
"action:manipulation;overscroll-behavior:none}\nbutton{font-family:inherit;color:inherit}\n.a",
"pp{--glow:#0f3b34;--edge:#5FB89A;position:relative;width:100%;max-width:430px;min-height:1",
"00dvh;display:flex;flex-direction:column;gap:12px;padding:calc(env(safe-area-inset-top) + ",
"12px) 20px calc(env(safe-area-inset-bottom) + 16px);background:radial-gradient(120% 42% at",
" 50% 0,var(--glow),transparent 72%),#040B18}\n.app[data-c=AED]{--glow:#17386f;--edge:#6FA4F",
"2}\n.ds{display:flex;flex:none;gap:7px;overflow-x:auto;margin:0 -20px;padding:0 20px;scroll",
"bar-width:none}.ds::-webkit-scrollbar{display:none}\n.ds button{flex:none;min-height:38px;b",
"order-radius:12px;border:1px solid rgba(255,255,255,.13);background:rgba(255,255,255,.04);",
"padding:0 13px;font-size:13px;font-weight:600;color:#A9B6C9}.ds button[aria-pressed=true]{",
"color:#241603;background:linear-gradient(180deg,#F3D58A,#D9A640 55%,#B98428);border-color:",
"transparent}\n.pick{display:flex;gap:4px;align-self:center;background:rgba(255,255,255,.06)",
";border:1px solid rgba(255,255,255,.1);border-radius:999px;padding:4px}\n.pick button{borde",
"r:0;background:none;color:#A9B6C9;font-size:14px;font-weight:600;padding:0 18px;border-rad",
"ius:999px;min-height:36px}.pick button[aria-pressed=true]{background:var(--edge);color:#04",
"121a}\n.card{--t:#fff;--g:#F3E3B4;--s:#EAC871;--in:rgba(3,9,20,.42);--ib:rgba(247,226,163,.",
"38);--ph:rgba(255,246,220,.74);position:relative;flex:none;aspect-ratio:1.586;border-radiu",
"s:22px;overflow:hidden;padding:19px 21px 17px;display:flex;flex-direction:column;isolation",
":isolate;color:var(--t);box-shadow:0 26px 48px -18px rgba(0,0,0,.85),0 0 0 1px rgba(247,22",
"6,163,.45) inset,0 1px 0 rgba(255,255,255,.25) inset}\n.card:after{content:'';position:abso",
"lute;inset:0;border-radius:22px;box-shadow:0 0 0 1px rgba(247,226,163,.45) inset;pointer-e",
"vents:none}\n.art{position:absolute;inset:0;width:100%;height:100%;z-index:-1;display:none}",
"\n.app[data-k=\"1P\"] [data-a=\"1P\"],.app[data-k=\"1A\"] [data-a=\"1A\"],.app\n[data-k=\"1P\"] .card{",
"background:radial-gradient(90% 120% at 82% 38%,#1d5b4d,#0a2c2a 55%,#041514)}[data-k=\"1A\"] ",
".card{background:radial-gradient(90% 120% at 82% 38%,#234a86,#0b2145 55%,#040d1f)}\n\n\n\n.ban",
"d{display:none;position:absolute;left:0;top:0;bottom:0;width:7px;background:linear-gradien",
"t(180deg,#1f8f6b,#0c5740)}[data-c=AED] .band{background:linear-gradient(180deg,#3f7ae0,#17",
"3f90)}\n\n\n\n\n.top{display:flex;align-items:center;gap:10px}.top img{width:33px;height:33px;b",
"order-radius:9px;box-shadow:0 0 0 1px rgba(247,226,163,.4)}.top b{font-weight:650;font-siz",
"e:13px;letter-spacing:.28em;color:var(--g)}.top i{margin-left:auto;font:500 21px 'Playfair",
" Display';color:var(--g)}\n.amt{margin:auto 0 0;font:500 56px/1 'Playfair Display';font-fea",
"ture-settings:\"lnum\";white-space:nowrap;letter-spacing:-.01em}.amt small{font-size:.42em;c",
"olor:var(--s);margin-right:8px;letter-spacing:0}.amt.zero{opacity:.62}\n.for{margin-top:9px",
";height:44px;flex:none;width:100%;background:var(--in);border:1px solid var(--ib);border-r",
"adius:12px;color:var(--t);font:500 17px Inter;padding:0 14px;outline:0}.for::placeholder{c",
"olor:var(--ph);opacity:1}.for:focus{border-color:var(--s);box-shadow:0 0 0 3px rgba(234,20",
"0,113,.2)}\n.foot{display:flex;justify-content:space-between;margin-top:10px;font-weight:60",
"0;font-size:11px;letter-spacing:.16em;color:var(--g)}\n.words{display:flex;flex:none;gap:8p",
"x;overflow-x:auto;margin:0 -20px;padding:2px 20px;scrollbar-width:none}.words::-webkit-scr",
"ollbar{display:none}\n.words button{flex:none;min-height:44px;padding:0 17px;border-radius:",
"14px;border:1px solid rgba(234,200,113,.28);background:rgba(255,255,255,.04);font-size:15p",
"x;font-weight:500}.words button[aria-pressed=true]{background:linear-gradient(180deg,#F3D5",
"8A,#D9A640 55%,#B98428);color:#241603;border-color:transparent}\n.keys{display:grid;grid-te",
"mplate-columns:repeat(3,1fr);gap:9px;flex:1;min-height:212px;max-height:330px}\n.keys butto",
"n{display:grid;place-items:center;border:1px solid rgba(255,255,255,.09);border-radius:18p",
"x;background:linear-gradient(180deg,rgba(255,255,255,.08),rgba(255,255,255,.03));font-size",
":27px;font-weight:500}.keys button:active,.words button:active{background:rgba(234,200,113",
",.25)}\n.save{flex:none;min-height:56px;border:0;border-radius:18px;font-size:18px;font-wei",
"ght:700;color:#241603;background:linear-gradient(180deg,#F3D58A,#D9A640 55%,#B98428);box-s",
"hadow:0 12px 26px -10px rgba(221,170,66,.6)}.save:disabled{opacity:.36;box-shadow:none}\n.o",
"k{position:absolute;inset:0;z-index:5;display:none;flex-direction:column;align-items:cente",
"r;padding:calc(env(safe-area-inset-top) + 15vh) 24px calc(env(safe-area-inset-bottom) + 28",
"px);background:radial-gradient(120% 46% at 50% 0,var(--glow),transparent 74%),#040B18;text",
"-align:center}\n.saved .ok{display:flex}.ok svg{width:112px;height:112px;color:#EAC871}.ok ",
"h2{margin:16px 0 30px;font:500 38px 'Playfair Display';color:#F7EBC8}\n.rc{position:relativ",
"e;width:100%;text-align:left;border-radius:20px;border:1px solid rgba(247,226,163,.42);bac",
"kground:linear-gradient(150deg,rgba(255,255,255,.075),rgba(255,255,255,.02));padding:20px ",
"22px 20px 30px;overflow:hidden}.rc:before{content:\"\";position:absolute;left:0;top:0;bottom",
":0;width:8px;background:var(--edge)}\n.rc span{display:block;font-size:14px;font-weight:500",
";color:#B8C4D6}.rc b{display:block;margin:7px 0 6px;font:500 40px/1.1 'Playfair Display';f",
"ont-feature-settings:\"lnum\";color:#F7EBC8}.rc b small{font-size:.55em;color:#EAC871;margin",
"-right:7px}.rc strong{display:block;font-size:18px;font-weight:600;overflow-wrap:anywhere}",
"\n.ok p{margin:16px 0 0;color:#A9B6C9;font-size:14px}.dn{margin-top:auto;width:100%;min-hei",
"ght:56px;border-radius:999px;border:1.5px solid #D9A640;background:transparent;color:#F0C8",
"69;font-size:18px;font-weight:650}.dn:active{background:rgba(234,200,113,.15)}\n.ring{strok",
"e-dasharray:302;stroke-dashoffset:0}.tick{stroke-dasharray:62;stroke-dashoffset:0}\n@media ",
"(prefers-reduced-motion:no-preference){.saved .ring{animation:r .5s ease-out}.saved .tick{",
"animation:t .28s .38s ease-out backwards}.saved .rc{animation:u .3s .3s ease-out backwards",
"}@keyframes r{from{stroke-dashoffset:302}}@keyframes t{from{stroke-dashoffset:62}}@keyfram",
"es u{from{opacity:0;transform:translateY(12px)}}}\n[data-k=\"1P\"] .card{background:radial-gr",
"adient(85% 120% at 12% 0,rgba(120,205,165,.13),transparent 58%),linear-gradient(140deg,#17",
"5f49 0,#0c4333 47%,#05231b 100%)}\n[data-k=\"1A\"] .card{background:radial-gradient(85% 120% ",
"at 12% 0,rgba(130,175,250,.14),transparent 58%),linear-gradient(140deg,#1b437a 0,#0e2b56 4",
"7%,#061630 100%)}\n[data-k=\"1T\"] .card{background:radial-gradient(85% 120% at 12% 0,rgba(23",
"5,150,165,.15),transparent 58%),linear-gradient(140deg,#72243a 0,#4b1526 47%,#260912 100%)",
"}\n.card{--in:rgba(2,16,12,.36);--ib:rgba(236,205,130,.46);box-shadow:0 28px 50px -20px rgb",
"a(0,0,0,.9),0 10px 30px -14px var(--edge)}\n[data-c=AED] .card{--in:rgba(3,10,26,.4)}[data-",
"c=TRIP] .card{--in:rgba(24,4,10,.4)}[data-c=TRIP] .band{background:linear-gradient(180deg,",
"#c2506b,#7a1f38)}.app[data-c=TRIP]{--glow:#5a1c30;--edge:#EE8FA3}.pick.three button{paddin",
"g:0 15px}@media (max-width:360px){.pick.three button{padding:0 10px;font-size:13px}}.pick ",
"button{white-space:nowrap}.pick [hidden]{display:none}\n.card:after{box-shadow:0 0 0 1.2px ",
"rgba(240,212,142,.62) inset,0 1.6px 0 rgba(255,250,225,.4) inset,0 -16px 30px -18px rgba(0",
",0,0,.6) inset}\n.amt{text-shadow:0 2px 10px rgba(0,0,0,.28)}.amt.zero{opacity:1;color:rgba",
"(255,255,255,.62)}.amt.zero small{color:var(--s)}\n.art{transition:opacity .2s}.app[data-l=",
"\"1\"] .art{opacity:.4}.wm,.brand{color:#FFF1C9}.pick{margin-top:2px}.app{gap:14px}\n\n.card{a",
"spect-ratio:388/232;padding-bottom:18px}.app{gap:12px}\n.chip{flex:none;width:46px;height:3",
"5px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}\n.nfc{flex:none;width:19px;height:21px;c",
"olor:var(--g);margin-left:1px}.nfc path{vector-effect:none}\n.foot{margin-top:0}\n.mid{displ",
"ay:flex;align-items:center;gap:17px;margin:auto 0}.chip{width:52px;height:40px}\n.av{flex:1",
";min-width:0;border-left:1px solid rgba(255,255,255,.2);padding:3px 0 3px 17px}.av span{di",
"splay:block;font-size:13px;font-weight:500;color:rgba(255,255,255,.76);margin-bottom:5px}\n",
".amt{margin:0;font:700 48px/1.05 Inter;font-feature-settings:\"tnum\" 0;letter-spacing:-.025",
"em;color:#fff;text-shadow:0 0 18px rgba(255,255,255,.22),0 2px 6px rgba(0,0,0,.35)}\n.amt s",
"mall{font-size:.6em;font-weight:700;color:#fff;letter-spacing:-.01em;margin-right:.26em}.a",
"mt.zero{color:rgba(255,255,255,.6);text-shadow:none}.amt.zero small{color:#fff}\n.rc b{font",
":700 38px/1.1 Inter;letter-spacing:-.025em;color:#fff}.rc b small{font-size:.6em;font-weig",
"ht:700;color:#fff;margin-right:.26em;letter-spacing:-.01em}\n.top b,.top i,.nfc,.foot,.ok h",
"2,.dn{color:#fff}\n.sg{transition:opacity .2s}.app[data-l=\"1\"] .sg{opacity:0}\n.app>.for{--t",
":#fff;--s:#EAC871;--ph:#A9B6C9;color:#fff;margin:0;height:52px;border-radius:16px;font-siz",
"e:17px;padding:0 17px;background:rgba(255,255,255,.055);border:1px solid rgba(234,200,113,",
".42)}\n.app[data-l=\"1\"] .art{opacity:.55}\n@media (max-height:740px){.app{gap:9px}.card{aspe",
"ct-ratio:388/212}.save{min-height:50px}.app>.for{height:46px}.keys{min-height:190px}}\n.ok ",
"p{line-height:1.5;max-width:320px;font-size:15px}.wait .ring,.wait .tick{visibility:hidden",
";animation:none!important}.wait .dn{visibility:hidden}.app[data-k] .pick{margin-top:0}\n.of",
"fs{position:absolute;inset:0;z-index:6;display:none;flex-direction:column;align-items:cent",
"er;text-align:center;padding:calc(env(safe-area-inset-top) + 20vh) 32px 28px;background:ra",
"dial-gradient(120% 46% at 50% 0,var(--glow),transparent 74%),#040B18}.offs svg{color:#EAC8",
"71}.offs h2{margin:18px 0 14px;font:500 36px 'Playfair Display';color:#fff}.offs p{margin:",
"0 0 10px;max-width:320px;font-size:16px;line-height:1.5;color:#C3CDDB}.offd .offs{display:",
"flex}.app.offd>:not(.offs){visibility:hidden}\n/* Light look: follows the phone's own light",
" or dark mode, by itself. The card keeps its colours. */\n@media (prefers-color-scheme:ligh",
"t){\nbody{background:#F4F1EA;color:#0F1B2D}\n.app{--glow:#CFE8DD;--edge:#1B7355;background:r",
"adial-gradient(120% 42% at 50% 0,var(--glow),transparent 72%),#F4F1EA}.app[data-c=AED]{--g",
"low:#CFDFF8;--edge:#275CAE}.app[data-c=TRIP]{--glow:#F4D3DA;--edge:#982A47}\n.pick{backgrou",
"nd:#fff;border-color:rgba(15,27,45,.16)}.pick button{color:#44536A}.pick button[aria-press",
"ed=true]{color:#fff}\n.card{box-shadow:0 18px 32px -18px rgba(10,30,30,.6)}\n.app>.for{--ph:",
"#56637A;color:#0F1B2D;background:#fff;border-color:rgba(160,112,28,.6)}.app>.for:focus{bor",
"der-color:#A0701C;box-shadow:0 0 0 3px rgba(185,132,40,.22)}\n.words button{background:#fff",
";color:#0F1B2D;border-color:rgba(160,112,28,.45)}\n.keys button{background:#fff;color:#0F1B",
"2D;border-color:rgba(15,27,45,.16);box-shadow:0 1px 2px rgba(15,27,45,.07)}.keys button:ac",
"tive,.words button:active{background:#F3E3B8}\n.save:disabled{opacity:1;color:#5B5038;backg",
"round:#E3D5B2}\n.ok,.offs{background:radial-gradient(120% 46% at 50% 0,var(--glow),transpar",
"ent 74%),#F4F1EA}.ok svg,.offs svg{color:#A0701C}\n.ok h2,.offs h2,.rc b,.rc b small,.rc st",
"rong{color:#0F1B2D}.ok p,.offs p,.rc span{color:#44536A}\n.rc{background:#fff;border-color:",
"rgba(160,112,28,.45)}.dn{color:#7A5510;border-color:#A0701C}.dn:active{background:#F3E3B8}",
"\n}\n</style></head><body><main class=\"app\" data-d=\"1\" data-k=\"1P\" data-c=\"PKR\"><div class=\"",
"pick\" role=\"group\" aria-label=\"Currency\"><button id=\"tb\" data-c=\"\" hidden></button><button",
" data-c=\"PKR\">Pakistan · PKR</button><button data-c=\"AED\">UAE · AED</button></div>\n<sectio",
"n class=\"card\" aria-label=\"Cash card\"><svg width=\"0\" height=\"0\" style=\"position:absolute\">",
"<defs><path id=\"rA\" d=\"M433.0 120.0L432.4 121.7L430.8 123.4L428.3 124.9L425.2 126.4L421.7 ",
"127.7L418.1 128.8L414.9 129.9L412.3 131.0L410.6 132.1L409.8 133.4L410.1 134.8L411.4 136.4L",
"413.4 138.3L416.1 140.5L419.0 142.8L421.9 145.2L424.3 147.6L426.2 149.9L427.1 152.1L427.0 ",
"153.9L425.9 155.3L423.8 156.3L421.0 156.9L417.5 157.2L413.8 157.2L410.0 157.1L406.6 157.0L",
"403.8 157.1L401.8 157.6L400.7 158.5L400.5 159.9L401.1 161.9L402.4 164.4L404.1 167.3L406.1 ",
"170.5L407.9 173.7L409.4 176.9L410.4 179.7L410.5 182.0L409.8 183.6L408.3 184.6L406.0 184.8L",
"403.1 184.4L399.7 183.5L396.2 182.2L392.8 180.9L389.6 179.6L386.9 178.8L384.9 178.5L383.5 ",
"179.0L382.8 180.3L382.7 182.3L383.1 185.1L383.7 188.4L384.5 192.1L385.1 195.8L385.4 199.2L",
"385.3 202.2L384.7 204.4L383.5 205.7L381.7 206.1L379.5 205.6L376.9 204.2L374.1 202.1L371.2 ",
"199.8L368.4 197.3L365.9 195.1L363.6 193.3L361.8 192.4L360.3 192.4L359.2 193.3L358.4 195.2L",
"357.8 198.0L357.3 201.3L356.8 205.0L356.1 208.7L355.3 212.0L354.1 214.8L352.8 216.7L351.2 ",
"217.5L349.4 217.2L347.5 216.0L345.5 213.8L343.6 210.9L341.7 207.7L339.9 204.4L338.3 201.4L",
"336.8 199.1L335.4 197.5L334.0 197.0L332.6 197.5L331.2 199.1L329.7 201.4L328.1 204.4L326.3 ",
"207.7L324.4 210.9L322.5 213.8L320.5 216.0L318.6 217.2L316.8 217.5L315.2 216.7L313.9 214.8L",
"312.7 212.0L311.9 208.7L311.2 205.0L310.7 201.3L310.2 198.0L309.6 195.2L308.8 193.3L307.7 ",
"192.4L306.2 192.4L304.4 193.3L302.1 195.1L299.6 197.3L296.8 199.8L293.9 202.1L291.1 204.2L",
"288.5 205.6L286.3 206.1L284.5 205.7L283.3 204.4L282.7 202.2L282.6 199.2L282.9 195.8L283.5 ",
"192.1L284.3 188.4L284.9 185.1L285.3 182.3L285.2 180.3L284.5 179.0L283.1 178.5L281.1 178.8L",
"278.4 179.6L275.2 180.9L271.8 182.2L268.3 183.5L264.9 184.4L262.0 184.8L259.7 184.6L258.2 ",
"183.6L257.5 182.0L257.6 179.7L258.6 176.9L260.1 173.7L261.9 170.5L263.9 167.3L265.6 164.4L",
"266.9 161.9L267.5 159.9L267.3 158.5L266.2 157.6L264.2 157.1L261.4 157.0L258.0 157.1L254.2 ",
"157.2L250.5 157.2L247.0 156.9L244.2 156.3L242.1 155.3L241.0 153.9L240.9 152.1L241.8 149.9L",
"243.7 147.6L246.1 145.2L249.0 142.8L251.9 140.5L254.6 138.3L256.6 136.4L257.9 134.8L258.2 ",
"133.4L257.4 132.1L255.7 131.0L253.1 129.9L249.9 128.8L246.3 127.7L242.8 126.4L239.7 124.9L",
"237.2 123.4L235.6 121.7L235.0 120.0L235.6 118.3L237.2 116.6L239.7 115.1L242.8 113.6L246.3 ",
"112.3L249.9 111.2L253.1 110.1L255.7 109.0L257.4 107.9L258.2 106.6L257.9 105.2L256.6 103.6L",
"254.6 101.7L251.9 99.5L249.0 97.2L246.1 94.8L243.7 92.4L241.8 90.1L240.9 87.9L241.0 86.1L2",
"42.1 84.7L244.2 83.7L247.0 83.1L250.5 82.8L254.2 82.8L258.0 82.9L261.4 83.0L264.2 82.9L266",
".2 82.4L267.3 81.5L267.5 80.1L266.9 78.1L265.6 75.6L263.9 72.7L261.9 69.5L260.1 66.3L258.6",
" 63.1L257.6 60.3L257.5 58.0L258.2 56.4L259.7 55.4L262.0 55.2L264.9 55.6L268.3 56.5L271.8 5",
"7.8L275.2 59.1L278.4 60.4L281.1 61.2L283.1 61.5L284.5 61.0L285.2 59.7L285.3 57.7L284.9 54.",
"9L284.3 51.6L283.5 47.9L282.9 44.2L282.6 40.8L282.7 37.8L283.3 35.6L284.5 34.3L286.3 33.9L",
"288.5 34.4L291.1 35.8L293.9 37.9L296.8 40.2L299.6 42.7L302.1 44.9L304.4 46.7L306.2 47.6L30",
"7.7 47.6L308.8 46.7L309.6 44.8L310.2 42.0L310.7 38.7L311.2 35.0L311.9 31.3L312.7 28.0L313.",
"9 25.2L315.2 23.3L316.8 22.5L318.6 22.8L320.5 24.0L322.5 26.2L324.4 29.1L326.3 32.3L328.1 ",
"35.6L329.7 38.6L331.2 40.9L332.6 42.5L334.0 43.0L335.4 42.5L336.8 40.9L338.3 38.6L339.9 35",
".6L341.7 32.3L343.6 29.1L345.5 26.2L347.5 24.0L349.4 22.8L351.2 22.5L352.8 23.3L354.1 25.2",
"L355.3 28.0L356.1 31.3L356.8 35.0L357.3 38.7L357.8 42.0L358.4 44.8L359.2 46.7L360.3 47.6L3",
"61.8 47.6L363.6 46.7L365.9 44.9L368.4 42.7L371.2 40.2L374.1 37.9L376.9 35.8L379.5 34.4L381",
".7 33.9L383.5 34.3L384.7 35.6L385.3 37.8L385.4 40.8L385.1 44.2L384.5 47.9L383.7 51.6L383.1",
" 54.9L382.7 57.7L382.8 59.7L383.5 61.0L384.9 61.5L386.9 61.2L389.6 60.4L392.8 59.1L396.2 5",
"7.8L399.7 56.5L403.1 55.6L406.0 55.2L408.3 55.4L409.8 56.4L410.5 58.0L410.4 60.3L409.4 63.",
"1L407.9 66.3L406.1 69.5L404.1 72.7L402.4 75.6L401.1 78.1L400.5 80.1L400.7 81.5L401.8 82.4L",
"403.8 82.9L406.6 83.0L410.0 82.9L413.8 82.8L417.5 82.8L421.0 83.1L423.8 83.7L425.9 84.7L42",
"7.0 86.1L427.1 87.9L426.2 90.1L424.3 92.4L421.9 94.8L419.0 97.2L416.1 99.5L413.4 101.7L411",
".4 103.6L410.1 105.2L409.8 106.6L410.6 107.9L412.3 109.0L414.9 110.1L418.1 111.2L421.7 112",
".3L425.2 113.6L428.3 115.1L430.8 116.6L432.4 118.3Z\"/><path id=\"rB\" d=\"M409.0 120.0L408.6 ",
"121.0L407.4 121.9L405.6 122.8L403.4 123.6L400.9 124.4L398.3 125.1L396.0 125.7L394.2 126.3L",
"393.0 127.0L392.5 127.7L392.8 128.5L393.8 129.5L395.4 130.6L397.4 131.8L399.7 133.1L402.0 ",
"134.4L403.9 135.8L405.4 137.2L406.3 138.4L406.4 139.4L405.8 140.3L404.4 140.9L402.5 141.3L",
"400.1 141.5L397.4 141.5L394.8 141.5L392.4 141.6L390.5 141.7L389.2 142.0L388.5 142.6L388.6 ",
"143.4L389.3 144.6L390.6 146.1L392.2 147.8L394.1 149.6L395.9 151.5L397.5 153.4L398.6 155.1L",
"399.1 156.5L399.0 157.5L398.1 158.1L396.6 158.4L394.6 158.3L392.3 157.8L389.7 157.2L387.2 ",
"156.5L384.9 156.0L383.0 155.6L381.6 155.5L380.8 155.9L380.6 156.8L381.0 158.1L381.9 159.8L",
"383.1 161.9L384.4 164.2L385.6 166.5L386.7 168.7L387.3 170.6L387.4 172.1L387.0 173.0L386.1 ",
"173.4L384.6 173.3L382.7 172.7L380.5 171.6L378.2 170.4L375.9 169.1L373.8 167.9L372.1 167.0L",
"370.8 166.6L369.9 166.8L369.5 167.6L369.6 169.0L370.0 170.9L370.5 173.2L371.2 175.7L371.8 ",
"178.3L372.3 180.6L372.4 182.6L372.1 184.1L371.5 185.0L370.5 185.1L369.1 184.6L367.4 183.5L",
"365.5 181.9L363.6 180.1L361.8 178.2L360.1 176.6L358.6 175.3L357.4 174.6L356.6 174.5L356.0 ",
"175.2L355.7 176.5L355.6 178.4L355.5 180.8L355.5 183.4L355.5 186.1L355.3 188.5L354.9 190.4L",
"354.3 191.8L353.4 192.4L352.4 192.3L351.2 191.4L349.8 189.9L348.4 188.0L347.1 185.7L345.8 ",
"183.4L344.6 181.4L343.5 179.8L342.5 178.8L341.7 178.5L341.0 179.0L340.3 180.2L339.7 182.0L",
"339.1 184.3L338.4 186.9L337.6 189.4L336.8 191.6L335.9 193.4L335.0 194.6L334.0 195.0L333.0 ",
"194.6L332.1 193.4L331.2 191.6L330.4 189.4L329.6 186.9L328.9 184.3L328.3 182.0L327.7 180.2L",
"327.0 179.0L326.3 178.5L325.5 178.8L324.5 179.8L323.4 181.4L322.2 183.4L320.9 185.7L319.6 ",
"188.0L318.2 189.9L316.8 191.4L315.6 192.3L314.6 192.4L313.7 191.8L313.1 190.4L312.7 188.5L",
"312.5 186.1L312.5 183.4L312.5 180.8L312.4 178.4L312.3 176.5L312.0 175.2L311.4 174.5L310.6 ",
"174.6L309.4 175.3L307.9 176.6L306.2 178.2L304.4 180.1L302.5 181.9L300.6 183.5L298.9 184.6L",
"297.5 185.1L296.5 185.0L295.9 184.1L295.6 182.6L295.7 180.6L296.2 178.3L296.8 175.7L297.5 ",
"173.2L298.0 170.9L298.4 169.0L298.5 167.6L298.1 166.8L297.2 166.6L295.9 167.0L294.2 167.9L",
"292.1 169.1L289.8 170.4L287.5 171.6L285.3 172.7L283.4 173.3L281.9 173.4L281.0 173.0L280.6 ",
"172.1L280.7 170.6L281.3 168.7L282.4 166.5L283.6 164.2L284.9 161.9L286.1 159.8L287.0 158.1L",
"287.4 156.8L287.2 155.9L286.4 155.5L285.0 155.6L283.1 156.0L280.8 156.5L278.3 157.2L275.7 ",
"157.8L273.4 158.3L271.4 158.4L269.9 158.1L269.0 157.5L268.9 156.5L269.4 155.1L270.5 153.4L",
"272.1 151.5L273.9 149.6L275.8 147.8L277.4 146.1L278.7 144.6L279.4 143.4L279.5 142.6L278.8 ",
"142.0L277.5 141.7L275.6 141.6L273.2 141.5L270.6 141.5L267.9 141.5L265.5 141.3L263.6 140.9L",
"262.2 140.3L261.6 139.4L261.7 138.4L262.6 137.2L264.1 135.8L266.0 134.4L268.3 133.1L270.6 ",
"131.8L272.6 130.6L274.2 129.5L275.2 128.5L275.5 127.7L275.0 127.0L273.8 126.3L272.0 125.7L",
"269.7 125.1L267.1 124.4L264.6 123.6L262.4 122.8L260.6 121.9L259.4 121.0L259.0 120.0L259.4 ",
"119.0L260.6 118.1L262.4 117.2L264.6 116.4L267.1 115.6L269.7 114.9L272.0 114.3L273.8 113.7L",
"275.0 113.0L275.5 112.3L275.2 111.5L274.2 110.5L272.6 109.4L270.6 108.2L268.3 106.9L266.0 ",
"105.6L264.1 104.2L262.6 102.8L261.7 101.6L261.6 100.6L262.2 99.7L263.6 99.1L265.5 98.7L267",
".9 98.5L270.6 98.5L273.2 98.5L275.6 98.4L277.5 98.3L278.8 98.0L279.5 97.4L279.4 96.6L278.7",
" 95.4L277.4 93.9L275.8 92.2L273.9 90.4L272.1 88.5L270.5 86.6L269.4 84.9L268.9 83.5L269.0 8",
"2.5L269.9 81.9L271.4 81.6L273.4 81.7L275.7 82.2L278.3 82.8L280.8 83.5L283.1 84.0L285.0 84.",
"4L286.4 84.5L287.2 84.1L287.4 83.2L287.0 81.9L286.1 80.2L284.9 78.1L283.6 75.8L282.4 73.5L",
"281.3 71.3L280.7 69.4L280.6 67.9L281.0 67.0L281.9 66.6L283.4 66.7L285.3 67.3L287.5 68.4L28",
"9.8 69.6L292.1 70.9L294.2 72.1L295.9 73.0L297.2 73.4L298.1 73.2L298.5 72.4L298.4 71.0L298.",
"0 69.1L297.5 66.8L296.8 64.3L296.2 61.7L295.7 59.4L295.6 57.4L295.9 55.9L296.5 55.0L297.5 ",
"54.9L298.9 55.4L300.6 56.5L302.5 58.1L304.4 59.9L306.2 61.8L307.9 63.4L309.4 64.7L310.6 65",
".4L311.4 65.5L312.0 64.8L312.3 63.5L312.4 61.6L312.5 59.2L312.5 56.6L312.5 53.9L312.7 51.5",
"L313.1 49.6L313.7 48.2L314.6 47.6L315.6 47.7L316.8 48.6L318.2 50.1L319.6 52.0L320.9 54.3L3",
"22.2 56.6L323.4 58.6L324.5 60.2L325.5 61.2L326.3 61.5L327.0 61.0L327.7 59.8L328.3 58.0L328",
".9 55.7L329.6 53.1L330.4 50.6L331.2 48.4L332.1 46.6L333.0 45.4L334.0 45.0L335.0 45.4L335.9",
" 46.6L336.8 48.4L337.6 50.6L338.4 53.1L339.1 55.7L339.7 58.0L340.3 59.8L341.0 61.0L341.7 6",
"1.5L342.5 61.2L343.5 60.2L344.6 58.6L345.8 56.6L347.1 54.3L348.4 52.0L349.8 50.1L351.2 48.",
"6L352.4 47.7L353.4 47.6L354.3 48.2L354.9 49.6L355.3 51.5L355.5 53.9L355.5 56.6L355.5 59.2L",
"355.6 61.6L355.7 63.5L356.0 64.8L356.6 65.5L357.4 65.4L358.6 64.7L360.1 63.4L361.8 61.8L36",
"3.6 59.9L365.5 58.1L367.4 56.5L369.1 55.4L370.5 54.9L371.5 55.0L372.1 55.9L372.4 57.4L372.",
"3 59.4L371.8 61.7L371.2 64.3L370.5 66.8L370.0 69.1L369.6 71.0L369.5 72.4L369.9 73.2L370.8 ",
"73.4L372.1 73.0L373.8 72.1L375.9 70.9L378.2 69.6L380.5 68.4L382.7 67.3L384.6 66.7L386.1 66",
".6L387.0 67.0L387.4 67.9L387.3 69.4L386.7 71.3L385.6 73.5L384.4 75.8L383.1 78.1L381.9 80.2",
"L381.0 81.9L380.6 83.2L380.8 84.1L381.6 84.5L383.0 84.4L384.9 84.0L387.2 83.5L389.7 82.8L3",
"92.3 82.2L394.6 81.7L396.6 81.6L398.1 81.9L399.0 82.5L399.1 83.5L398.6 84.9L397.5 86.6L395",
".9 88.5L394.1 90.4L392.2 92.2L390.6 93.9L389.3 95.4L388.6 96.6L388.5 97.4L389.2 98.0L390.5",
" 98.3L392.4 98.4L394.8 98.5L397.4 98.5L400.1 98.5L402.5 98.7L404.4 99.1L405.8 99.7L406.4 1",
"00.6L406.3 101.6L405.4 102.8L403.9 104.2L402.0 105.6L399.7 106.9L397.4 108.2L395.4 109.4L3",
"93.8 110.5L392.8 111.5L392.5 112.3L393.0 113.0L394.2 113.7L396.0 114.3L398.3 114.9L400.9 1",
"15.6L403.4 116.4L405.6 117.2L407.4 118.1L408.6 119.0Z\"/><path id=\"rC\" d=\"M384.0 120.0L383.",
"7 120.6L383.0 121.2L382.0 121.7L380.9 122.2L380.2 122.8L379.9 123.3L380.1 123.8L380.8 124.",
"5L381.7 125.1L382.7 125.8L383.3 126.5L383.5 127.1L383.1 127.7L382.3 128.1L381.2 128.5L380.",
"2 128.9L379.3 129.3L378.9 129.8L379.1 130.4L379.7 131.1L380.5 131.9L381.3 132.7L381.9 133.",
"4L382.0 134.1L381.5 134.6L380.7 134.9L379.5 135.2L378.4 135.4L377.5 135.7L377.1 136.1L377.",
"2 136.7L377.6 137.5L378.3 138.4L379.0 139.3L379.5 140.1L379.5 140.8L379.0 141.2L378.1 141.",
"4L376.9 141.5L375.8 141.5L374.9 141.7L374.4 142.0L374.3 142.7L374.7 143.5L375.3 144.5L375.",
"8 145.5L376.2 146.4L376.1 147.0L375.5 147.4L374.6 147.5L373.4 147.4L372.3 147.3L371.4 147.",
"3L370.8 147.6L370.7 148.2L370.9 149.1L371.4 150.1L371.8 151.2L372.0 152.1L371.8 152.7L371.",
"2 153.0L370.3 153.0L369.1 152.7L368.0 152.4L367.1 152.3L366.5 152.5L366.3 153.1L366.4 154.",
"0L366.7 155.1L367.0 156.3L367.0 157.2L366.7 157.8L366.1 158.0L365.2 157.8L364.1 157.4L363.",
"1 156.9L362.2 156.7L361.6 156.8L361.3 157.4L361.3 158.3L361.4 159.4L361.5 160.6L361.4 161.",
"5L361.0 162.1L360.4 162.2L359.5 161.8L358.5 161.3L357.5 160.7L356.7 160.3L356.0 160.4L355.",
"7 160.9L355.5 161.8L355.5 162.9L355.4 164.1L355.2 165.0L354.8 165.5L354.1 165.5L353.3 165.",
"0L352.4 164.3L351.5 163.6L350.7 163.2L350.1 163.1L349.7 163.5L349.4 164.4L349.2 165.5L348.",
"9 166.7L348.6 167.5L348.1 168.0L347.4 167.9L346.7 167.3L345.9 166.5L345.1 165.7L344.4 165.",
"1L343.8 164.9L343.3 165.3L342.9 166.2L342.5 167.2L342.1 168.3L341.7 169.1L341.1 169.5L340.",
"5 169.3L339.8 168.7L339.1 167.7L338.5 166.8L337.8 166.1L337.3 165.9L336.8 166.2L336.2 166.",
"9L335.7 168.0L335.2 169.0L334.6 169.7L334.0 170.0L333.4 169.7L332.8 169.0L332.3 168.0L331.",
"8 166.9L331.2 166.2L330.7 165.9L330.2 166.1L329.5 166.8L328.9 167.7L328.2 168.7L327.5 169.",
"3L326.9 169.5L326.3 169.1L325.9 168.3L325.5 167.2L325.1 166.2L324.7 165.3L324.2 164.9L323.",
"6 165.1L322.9 165.7L322.1 166.5L321.3 167.3L320.6 167.9L319.9 168.0L319.4 167.5L319.1 166.",
"7L318.8 165.5L318.6 164.4L318.3 163.5L317.9 163.1L317.3 163.2L316.5 163.6L315.6 164.3L314.",
"7 165.0L313.9 165.5L313.2 165.5L312.8 165.0L312.6 164.1L312.5 162.9L312.5 161.8L312.3 160.",
"9L312.0 160.4L311.3 160.3L310.5 160.7L309.5 161.3L308.5 161.8L307.6 162.2L307.0 162.1L306.",
"6 161.5L306.5 160.6L306.6 159.4L306.7 158.3L306.7 157.4L306.4 156.8L305.8 156.7L304.9 156.",
"9L303.9 157.4L302.8 157.8L301.9 158.0L301.3 157.8L301.0 157.2L301.0 156.3L301.3 155.1L301.",
"6 154.0L301.7 153.1L301.5 152.5L300.9 152.3L300.0 152.4L298.9 152.7L297.7 153.0L296.8 153.",
"0L296.2 152.7L296.0 152.1L296.2 151.2L296.6 150.1L297.1 149.1L297.3 148.2L297.2 147.6L296.",
"6 147.3L295.7 147.3L294.6 147.4L293.4 147.5L292.5 147.4L291.9 147.0L291.8 146.4L292.2 145.",
"5L292.7 144.5L293.3 143.5L293.7 142.7L293.6 142.0L293.1 141.7L292.2 141.5L291.1 141.5L289.",
"9 141.4L289.0 141.2L288.5 140.8L288.5 140.1L289.0 139.3L289.7 138.4L290.4 137.5L290.8 136.",
"7L290.9 136.1L290.5 135.7L289.6 135.4L288.5 135.2L287.3 134.9L286.5 134.6L286.0 134.1L286.",
"1 133.4L286.7 132.7L287.5 131.9L288.3 131.1L288.9 130.4L289.1 129.8L288.7 129.3L287.8 128.",
"9L286.8 128.5L285.7 128.1L284.9 127.7L284.5 127.1L284.7 126.5L285.3 125.8L286.3 125.1L287.",
"2 124.5L287.9 123.8L288.1 123.3L287.8 122.8L287.1 122.2L286.0 121.7L285.0 121.2L284.3 120.",
"6L284.0 120.0L284.3 119.4L285.0 118.8L286.0 118.3L287.1 117.8L287.8 117.2L288.1 116.7L287.",
"9 116.2L287.2 115.5L286.3 114.9L285.3 114.2L284.7 113.5L284.5 112.9L284.9 112.3L285.7 111.",
"9L286.8 111.5L287.8 111.1L288.7 110.7L289.1 110.2L288.9 109.6L288.3 108.9L287.5 108.1L286.",
"7 107.3L286.1 106.6L286.0 105.9L286.5 105.4L287.3 105.1L288.5 104.8L289.6 104.6L290.5 104.",
"3L290.9 103.9L290.8 103.3L290.4 102.5L289.7 101.6L289.0 100.7L288.5 99.9L288.5 99.2L289.0 ",
"98.8L289.9 98.6L291.1 98.5L292.2 98.5L293.1 98.3L293.6 98.0L293.7 97.3L293.3 96.5L292.7 95",
".5L292.2 94.5L291.8 93.6L291.9 93.0L292.5 92.6L293.4 92.5L294.6 92.6L295.7 92.7L296.6 92.7",
"L297.2 92.4L297.3 91.8L297.1 90.9L296.6 89.9L296.2 88.8L296.0 87.9L296.2 87.3L296.8 87.0L2",
"97.7 87.0L298.9 87.3L300.0 87.6L300.9 87.7L301.5 87.5L301.7 86.9L301.6 86.0L301.3 84.9L301",
".0 83.7L301.0 82.8L301.3 82.2L301.9 82.0L302.8 82.2L303.9 82.6L304.9 83.1L305.8 83.3L306.4",
" 83.2L306.7 82.6L306.7 81.7L306.6 80.6L306.5 79.4L306.6 78.5L307.0 77.9L307.6 77.8L308.5 7",
"8.2L309.5 78.7L310.5 79.3L311.3 79.7L312.0 79.6L312.3 79.1L312.5 78.2L312.5 77.1L312.6 75.",
"9L312.8 75.0L313.2 74.5L313.9 74.5L314.7 75.0L315.6 75.7L316.5 76.4L317.3 76.8L317.9 76.9L",
"318.3 76.5L318.6 75.6L318.8 74.5L319.1 73.3L319.4 72.5L319.9 72.0L320.6 72.1L321.3 72.7L32",
"2.1 73.5L322.9 74.3L323.6 74.9L324.2 75.1L324.7 74.7L325.1 73.8L325.5 72.8L325.9 71.7L326.",
"3 70.9L326.9 70.5L327.5 70.7L328.2 71.3L328.9 72.3L329.5 73.2L330.2 73.9L330.7 74.1L331.2 ",
"73.8L331.8 73.1L332.3 72.0L332.8 71.0L333.4 70.3L334.0 70.0L334.6 70.3L335.2 71.0L335.7 72",
".0L336.2 73.1L336.8 73.8L337.3 74.1L337.8 73.9L338.5 73.2L339.1 72.3L339.8 71.3L340.5 70.7",
"L341.1 70.5L341.7 70.9L342.1 71.7L342.5 72.8L342.9 73.8L343.3 74.7L343.8 75.1L344.4 74.9L3",
"45.1 74.3L345.9 73.5L346.7 72.7L347.4 72.1L348.1 72.0L348.6 72.5L348.9 73.3L349.2 74.5L349",
".4 75.6L349.7 76.5L350.1 76.9L350.7 76.8L351.5 76.4L352.4 75.7L353.3 75.0L354.1 74.5L354.8",
" 74.5L355.2 75.0L355.4 75.9L355.5 77.1L355.5 78.2L355.7 79.1L356.0 79.6L356.7 79.7L357.5 7",
"9.3L358.5 78.7L359.5 78.2L360.4 77.8L361.0 77.9L361.4 78.5L361.5 79.4L361.4 80.6L361.3 81.",
"7L361.3 82.6L361.6 83.2L362.2 83.3L363.1 83.1L364.1 82.6L365.2 82.2L366.1 82.0L366.7 82.2L",
"367.0 82.8L367.0 83.7L366.7 84.9L366.4 86.0L366.3 86.9L366.5 87.5L367.1 87.7L368.0 87.6L36",
"9.1 87.3L370.3 87.0L371.2 87.0L371.8 87.3L372.0 87.9L371.8 88.8L371.4 89.9L370.9 90.9L370.",
"7 91.8L370.8 92.4L371.4 92.7L372.3 92.7L373.4 92.6L374.6 92.5L375.5 92.6L376.1 93.0L376.2 ",
"93.6L375.8 94.5L375.3 95.5L374.7 96.5L374.3 97.3L374.4 98.0L374.9 98.3L375.8 98.5L376.9 98",
".5L378.1 98.6L379.0 98.8L379.5 99.2L379.5 99.9L379.0 100.7L378.3 101.6L377.6 102.5L377.2 1",
"03.3L377.1 103.9L377.5 104.3L378.4 104.6L379.5 104.8L380.7 105.1L381.5 105.4L382.0 105.9L3",
"81.9 106.6L381.3 107.3L380.5 108.1L379.7 108.9L379.1 109.6L378.9 110.2L379.3 110.7L380.2 1",
"11.1L381.2 111.5L382.3 111.9L383.1 112.3L383.5 112.9L383.3 113.5L382.7 114.2L381.7 114.9L3",
"80.8 115.5L380.1 116.2L379.9 116.7L380.2 117.2L380.9 117.8L382.0 118.3L383.0 118.8L383.7 1",
"19.4Z\"/><linearGradient id=\"sh\" x1=\"0\" x2=\"1\"><stop offset=\".42\" stop-color=\"#000\"/><stop ",
"offset=\".74\" stop-color=\"#fff\"/></linearGradient><filter id=\"bl\" x=\"-30%\" y=\"-60%\" width=\"",
"160%\" height=\"220%\"><feGaussianBlur stdDeviation=\"9\"/></filter><mask id=\"stm\"><rect width=",
"\"388\" height=\"232\" fill=\"url(#sh)\" opacity=\".2\"/><rect x=\"262\" y=\"14\" width=\"130\" height=\"",
"42\" rx=\"20\" fill=\"#000\" filter=\"url(#bl)\" opacity=\".85\"/><rect x=\"-20\" y=\"196\" width=\"430\"",
" height=\"60\" fill=\"#000\" filter=\"url(#bl)\" opacity=\".85\"/></mask><linearGradient id=\"cg\" x",
"1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop stop-color=\"#F8E3A4\"/><stop offset=\".48\" stop-color=\"#DDB",
"65C\"/><stop offset=\"1\" stop-color=\"#B98A35\"/></linearGradient></defs></svg><svg class=\"art",
"\" data-a=\"1P\" viewBox=\"0 0 388 232\" preserveAspectRatio=\"xMidYMid slice\"><defs><linearGrad",
"ient id=\"gf1P\" gradientUnits=\"userSpaceOnUse\" x1=\"224\" y1=\"232\" x2=\"430\" y2=\"0\"><stop stop",
"-color=\"#A98B40\"/><stop offset=\".5\" stop-color=\"#FFF0BF\"/><stop offset=\"1\" stop-color=\"#B7",
"964A\"/></linearGradient></defs><g mask=\"url(#stm)\"><g fill=\"none\" stroke=\"url(#gf1P)\" stro",
"ke-width=\".55\"><use href=\"#rA\" transform=\"rotate(0.000 334 120)\"/><use href=\"#rA\" transfor",
"m=\"rotate(3.333 334 120)\"/><use href=\"#rA\" transform=\"rotate(6.667 334 120)\"/><use href=\"#",
"rA\" transform=\"rotate(10.000 334 120)\"/><use href=\"#rA\" transform=\"rotate(13.333 334 120)\"",
"/><use href=\"#rA\" transform=\"rotate(16.667 334 120)\"/><use href=\"#rB\" transform=\"rotate(0.",
"000 334 120)\"/><use href=\"#rB\" transform=\"rotate(3.750 334 120)\"/><use href=\"#rB\" transfor",
"m=\"rotate(7.500 334 120)\"/><use href=\"#rB\" transform=\"rotate(11.250 334 120)\"/><g stroke-w",
"idth=\".7\"><use href=\"#rC\" transform=\"rotate(0.000 334 120)\"/><use href=\"#rC\" transform=\"ro",
"tate(4.091 334 120)\"/><circle cx=\"334\" cy=\"120\" r=\"44\"/></g></g><g class=\"sg\" opacity=\".72",
"\"><text x=\"334\" y=\"135\" text-anchor=\"middle\" font-family=\"Playfair Display\" font-weight=\"6",
"00\" font-size=\"44\" fill=\"url(#gf1P)\">Rs</text></g></g></svg><svg class=\"art\" data-a=\"1A\" v",
"iewBox=\"0 0 388 232\" preserveAspectRatio=\"xMidYMid slice\"><defs><linearGradient id=\"gf1A\" ",
"gradientUnits=\"userSpaceOnUse\" x1=\"224\" y1=\"232\" x2=\"430\" y2=\"0\"><stop stop-color=\"#A98B40",
"\"/><stop offset=\".5\" stop-color=\"#FFF0BF\"/><stop offset=\"1\" stop-color=\"#B7964A\"/></linear",
"Gradient></defs><g mask=\"url(#stm)\"><g fill=\"none\" stroke=\"url(#gf1A)\" stroke-width=\".55\">",
"<use href=\"#rA\" transform=\"rotate(0.000 334 120)\"/><use href=\"#rA\" transform=\"rotate(3.333",
" 334 120)\"/><use href=\"#rA\" transform=\"rotate(6.667 334 120)\"/><use href=\"#rA\" transform=\"",
"rotate(10.000 334 120)\"/><use href=\"#rA\" transform=\"rotate(13.333 334 120)\"/><use href=\"#r",
"A\" transform=\"rotate(16.667 334 120)\"/><use href=\"#rB\" transform=\"rotate(0.000 334 120)\"/>",
"<use href=\"#rB\" transform=\"rotate(3.750 334 120)\"/><use href=\"#rB\" transform=\"rotate(7.500",
" 334 120)\"/><use href=\"#rB\" transform=\"rotate(11.250 334 120)\"/><g stroke-width=\".7\"><use ",
"href=\"#rC\" transform=\"rotate(0.000 334 120)\"/><use href=\"#rC\" transform=\"rotate(4.091 334 ",
"120)\"/><circle cx=\"334\" cy=\"120\" r=\"44\"/></g></g><g class=\"sg\" opacity=\".72\"><g transform=",
"\"translate(313 101) scale(.79)\" fill=\"none\" stroke=\"url(#gf1A)\" stroke-width=\"5.4\"><path d",
"=\"M9 2.7H21C36 2.7 45 11 45 24S36 45.3 21 45.3H9M13 2.7V45.3\"/><path d=\"M0 19.5H54M0 28.5H",
"54\" stroke-width=\"3.6\"/></g></g></g></svg><div class=\"band\"></div><div class=\"top\"><img sr",
"c=\"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAQDAwMDAgQDAwMEBAQFBgoGBgUFBgwI",
"CQcKDgwPDg4MDQ0PERYTDxAVEQ0NExoTFRcYGRkZDxIbHRsYHRYYGRj/2wBDAQQEBAYFBgsGBgsYEA0QGBgYGBgYGB",
"gYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBj/wAARCACWAJYDASIAAhEBAxEB/8QAHwAA",
"AQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFD",
"KBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4",
"eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8v",
"P09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEE",
"BSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWV",
"pjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX",
"2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD8/wCremaZqOtavbaVpFjcX19cyCKC2tozJJK56Kqjkk",
"+gplhY3mp6pbadp9tLc3dzKsMMESlnkdiAqqB1JJAAr7Q8P2Gh/sv+GToujC01H4uahbj+1tZwssegRuufstuennYP",
"zN/TaK1w9Cpia0cPRV5y/Lq35L/gGdWrCjB1KjskedWf7P3g/wCGenQan8eNeuW1mSMTReCvDzo94ARkfap+VhB9Bk",
"+h7UyX4szaBmD4ZfDvwn4Otl4SdbMX96w7FrifJJ+grP1Kdru7nvLuZ7i6mYySzzMXeRjyWZjySfU1zt1t5xivrYcF",
"YaMebGSdSXZ6RXpFaP8A7eu/Q8b+3qrdqK5V+P3/AOVjdn+O/wAcXkLn4k6zH6LF5aAfgEpg/aF+PEJwnxS18f8AA0",
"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",
"kn3NQUUV9MkkrI8TcKKKKYH//Z\" alt=\"\"><b>AEKSION</b><i>Cash</i><svg class=\"nfc\" viewBox=\"0 0 ",
"20 22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" aria-hidd",
"en=\"true\"><path d=\"M3 8.2q1.7 2.8 0 5.6M7.4 5.6q3.2 5.4 0 10.8M11.8 3.1q4.6 7.9 0 15.8M16.",
"2.9q5.8 10.1 0 20.2\" /></svg></div><div class=\"mid\"><svg class=\"chip\" viewBox=\"0 0 46 35\" ",
"aria-hidden=\"true\"><rect x=\".5\" y=\".5\" width=\"45\" height=\"34\" rx=\"7\" fill=\"url(#cg)\" strok",
"e=\"#FFF0C2\" stroke-opacity=\".6\"/><g fill=\"none\" stroke=\"#5E420F\" stroke-opacity=\".72\" stro",
"ke-width=\"1\"><rect x=\"16\" y=\"9.5\" width=\"14\" height=\"16\" rx=\"4\"/><path d=\"M1 12H16M1 23H16",
"M30 12H45M30 23H45M23 1V9.5M23 25.5V34\"/></g></svg><div class=\"av\"><span>Amount</span><div",
" class=\"amt zero\" id=\"a\" aria-live=\"polite\"></div></div></div><div class=\"foot\"><span id=\"",
"nm\"></span><span id=\"cc\"></span></div></section>\n<input class=\"for\" id=\"w\" placeholder=\"Wh",
"at for?\" aria-label=\"What for?\" maxlength=\"60\" autocomplete=\"off\" enterkeyhint=\"done\"><div",
" class=\"words\" id=\"q\"></div><div class=\"keys\" id=\"k0\"></div><button class=\"save\" id=\"s\" di",
"sabled>Save</button>\n<section class=\"offs\" role=\"status\"><svg width=\"72\" height=\"72\" viewB",
"ox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\"",
" stroke-linejoin=\"round\"><path d=\"M12 3v9M6.4 6.9a8 8 0 1 0 11.2 0\"/></svg><h2>Turned off<",
"/h2><p>The cash card is turned off in AEKSION. Nothing is saved while it is off.</p><p>To ",
"turn it on, open AEKSION, Settings, Captured payments, Cash card.</p></section><section cl",
"ass=\"ok\" role=\"status\"><svg viewBox=\"0 0 112 112\" fill=\"none\" stroke=\"currentColor\" stroke",
"-width=\"7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle class=\"ring\" cx=\"56\" cy=",
"\"56\" r=\"48\" transform=\"rotate(-90 56 56)\"/><path class=\"tick\" d=\"M37 58L51 71 76 43\"/></sv",
"g><h2 id=\"hd\">Saved</h2><div class=\"rc\"><span>Cash expense</span><b id=\"d1\"></b><strong id",
"=\"d2\"></strong></div><p id=\"nt\"></p><button class=\"dn\" id=\"dn\">Add another</button></secti",
"on>\n</main><script>\nvar app=document.querySelector('.app'),A='',C='PKR',done=false,$=funct",
"ion(i){return document.getElementById(i)},D={PKR:['Chai','Rickshaw','Roti','Fruit','Mobile",
" load','Medicine'],AED:['Tea','Food','Taxi','Bus','Groceries','Gift']},W=D,T=null;/* T = t",
"he trip you are on: {n:name, c:currency}, when it is not rupees or dirhams */\n/* quick wor",
"ds: your own, 8 at most. The usual ones only fill the row while you have fewer than 4 */\nv",
"ar DT=['Food','Taxi','Hotel','Coffee','Tickets','Gift'];\nfunction mix(my){var o={};['PKR',",
"'AED'].concat(T?T.c:[]).forEach(function(c){var l=[],have={},put=function(t){t=String(t);v",
"ar k=t.toLowerCase();if(t&&!have[k]){have[k]=1;l.push(t.charAt(0).toUpperCase()+t.slice(1)",
")}};((my&&my[c])||[]).slice(0,8).forEach(put);if(l.length<4)(D[c]||DT).forEach(function(t)",
"{if(l.length<6)put(t)});o[c]=l});return o}\nfunction sym(){return C==='PKR'?'Rs.':C}\nfuncti",
"on isT(){return !!T&&C===T.c}\nfunction fmt(a){var p=String(a||'0').split('.');return Numbe",
"r(p[0]||0).toLocaleString('en-US')+(p.length>1?'.'+p[1]:'')}\nfunction draw(){var e=$('a');",
"e.innerHTML='<small>'+sym()+'</small>'+fmt(A);e.className='amt'+(A?'':' zero');var z=48;e.",
"style.fontSize=z+'px';while(z>24&&e.scrollWidth>e.clientWidth)e.style.fontSize=--z+'px';ap",
"p.dataset.l=A.replace('.','').length>4?'1':'0';$('s').disabled=done||!(+A>0);\n  app.datase",
"t.c=isT()?'TRIP':C;app.dataset.k=app.dataset.d+(isT()?'T':C[0]);$('cc').textContent=isT()?",
"T.n.toUpperCase()+' · '+C:C==='PKR'?'PAKISTAN · PKR':'UAE · AED';[].forEach.call($('q').ch",
"ildren,function(b){b.setAttribute('aria-pressed',String(b.textContent===$('w').value.trim(",
")))})}\nfunction words(){$('q').innerHTML='';(W[C]||DT).forEach(function(t){var b=document.",
"createElement('button');b.textContent=t;b.onclick=function(){$('w').value=$('w').value===t",
"?'':t;draw()};$('q').appendChild(b)});$('q').scrollLeft=0}\nfunction press(t){if(done)retur",
"n;\n  if(t==='del'){A=A.slice(0,-1);return draw()}\n  if(t==='x')t=C==='PKR'?'00':'.';\n  if(",
"t==='.'){if(A.indexOf('.')<0)A=(A||'0')+'.';return draw()}\n  var d=A.split('.')[1];if(d!=n",
"ull&&d.length>=2)return;\n  var n=(A+t).replace(/^0+(?=\\d)/,'');if(n==='00')n='0';if(n.spli",
"t('.')[0].length>7)return;A=n==='0'&&C==='PKR'?'':n;draw()}\n['1','2','3','4','5','6','7','",
"8','9','x','0','del'].forEach(function(t){var b=document.createElement('button');b.id='key",
"-'+t;b.innerHTML=t==='del'?'<svg width=\"28\" height=\"28\" viewBox=\"0 0 24 24\" fill=\"none\" st",
"roke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><pat",
"h d=\"M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7zM12 9.5l5 5M17 9.5l-5 5\"/></svg>':t;if(",
"t==='del')b.setAttribute('aria-label','Delete');b.onclick=function(){press(t)};$('k0').app",
"endChild(b)});\nfunction cur(c){if(done)return;C=c;if(c==='PKR')A=A.split('.')[0].replace(/",
"^0+/,'');$('key-x').textContent=c==='PKR'?'00':'.';document.querySelectorAll('.pick button",
"').forEach(function(x){x.setAttribute('aria-pressed',String(x.dataset.c===c))});words();dr",
"aw()}\ndocument.querySelectorAll('.pick button').forEach(function(b){b.onclick=function(){c",
"ur(b.dataset.c)}});\n$('w').oninput=draw;$('w').onkeydown=function(e){if(e.key==='Enter')th",
"is.blur()};\nfunction stamp(){var d=new Date(),p=function(n){return String(n).padStart(2,'0",
"')},o=-d.getTimezoneOffset(),a=Math.abs(o);return d.getFullYear()+'-'+p(d.getMonth()+1)+'-",
"'+p(d.getDate())+'T'+p(d.getHours())+':'+p(d.getMinutes())+':'+p(d.getSeconds())+(o<0?'-':",
"'+')+p(Math.floor(a/60))+':'+p(a%60)}\n$('s').onclick=function(){if(done||!(+A>0))return;do",
"ne=true;$('w').blur();var what=$('w').value.replace(/[|\\r\\n]+/g,' ').replace(/\\s+/g,' ').t",
"rim()||'Cash';\n  $('d1').innerHTML='<small>'+sym()+'</small>'+fmt(A.replace(/\\.$/,''));$('",
"d2').textContent=what;app.classList.add('saved','wait');$('hd').textContent='Saving';$('nt",
"').textContent='';\n  var l=stamp()+' | '+(+A)+' | '+what+' | Cash '+C;window.aekLines.push",
"(l);clearTimeout(tm);tm=setTimeout(function(){$('hd').textContent='One more step';$('nt').",
"textContent='Tap X at the top to finish saving.'},2500);\n  try{location.href='aeksion-cash",
"://save?'+encodeURIComponent(l)}catch(e){}};\nvar tm=0;window.aekLines=[];\nwindow.aekOk=fun",
"ction(){clearTimeout(tm);app.classList.remove('wait');$('hd').textContent='Saved';$('nt').",
"textContent='It is safe on your phone. It goes to To review with the next hourly upload.';",
"return 'ok'};\nwindow.aekBad=function(m){clearTimeout(tm);$('hd').textContent='Not saved';$",
"('nt').textContent=m;$('dn').style.visibility='visible';return 'ok'};\nfunction fresh(){don",
"e=false;A='';$('w').value='';$('dn').style.visibility='';app.classList.remove('saved','wai",
"t');words();draw()}\ndocument.addEventListener('visibilitychange',function(){if(document.hi",
"dden&&done&&!app.classList.contains('wait'))fresh()});\n$('dn').onclick=fresh;\n/* the third",
" button, only while a trip in another currency runs */\nfunction trip(t){var was=isT();T=t&",
"&t.c&&t.n?{n:String(t.n),c:String(t.c)}:null;var b=$('tb'),x=document.querySelectorAll('.p",
"ick button');b.hidden=!T;b.dataset.c=T?T.c:'';b.textContent=T?(T.n.length>12?T.n.slice(0,1",
"1).trim()+'…':T.n)+' · '+T.c:'';\n  x[1].textContent=T?'PKR':'Pakistan · PKR';x[2].textCont",
"ent=T?'AED':'UAE · AED';b.parentNode.classList.toggle('three',!!T);return was&&!isT()}\n/* ",
"what AEKSION says: {on, pk, name, trip}. It never changes a payment you have started, or a",
" currency you picked yourself. */\nvar picked=false;\nwindow.aekMode=function(s){s=s||{};var",
" idle=!done&&!A&&!$('w').value;if(idle&&'trip' in s&&trip(s.trip))picked=false;if(s.words)",
"W=mix(s.words);if(s.name!=null)$('nm').textContent=String(s.name).toUpperCase();\n  app.cla",
"ssList.toggle('offd',s.on===false);\n  if(idle){if(T&&!picked)cur(T.c);else if(typeof s.pk=",
"=='boolean'&&!picked)cur(s.pk?'PKR':'AED');else{words();draw()}}return 'ok'};\nwindow.aekWo",
"rds=function(w){W=mix(w);return 'ok'};/* shown from the next payment on, so nothing moves ",
"while you look */\ndocument.querySelectorAll('.pick button').forEach(function(b){b.addEvent",
"Listener('click',function(){picked=true})});\ndocument.addEventListener('visibilitychange',",
"function(){if(document.hidden){if(!A&&!$('w').value)picked=false}else try{location.href='a",
"eksion-cash://check?'}catch(e){}});\ncur('PKR');window.aekMode(__STATE__);</script></body><",
"/html>"
].join("");
const tag = "aeksion-cash://save?";
const own = FileManager.local();
const waitFile = own.joinPath(own.documentsDirectory(), "aeksion-cash-waiting.json");
const readyFile = own.joinPath(own.documentsDirectory(), "aeksion-cash-ready.txt");
const sentFile = own.joinPath(own.documentsDirectory(), "aeksion-cash-sent.json");
const linkFile = own.joinPath(own.documentsDirectory(), "aeksion-cash-link.json");
const wordFile = own.joinPath(own.documentsDirectory(), "aeksion-cash-words.json");
const askUrl = "https://gpkvelmrzalwoqvohdiz.supabase.co/rest/v1/rpc/cash_card";
const askKey = "sb_publishable_MshnqXWqd8CPK4dUlLnJ_g_e8yth5Ta"; // the app's public key, the same one the website uses
const seen = {};
let folder = null;

async function tell(title, message, button) {
  const a = new Alert();
  a.title = title; a.message = message; a.addCancelAction(button || "OK");
  await a.presentAlert();
}
// The Shortcuts folder, chosen once in Scriptable's settings (File Bookmarks).
function findFolder() {
  try { if (own.bookmarkExists("Shortcuts")) { return own.bookmarkedPath("Shortcuts"); } } catch (e) { }
  try {
    for (const b of own.allFileBookmarks()) {
      if (b.source === "siri_shortcuts") { continue; }
      const p = own.bookmarkedPath(b.name);
      if (/shortcuts/i.test(b.name) || own.fileExists(own.joinPath(p, "payments.txt"))) { return p; }
    }
  } catch (e) { }
  return null;
}
function waiting() {
  if (!own.fileExists(waitFile)) { return []; }
  const t = own.readString(waitFile);
  const l = JSON.parse(t || "[]");
  return Array.isArray(l) ? l : [];
}
function setWaiting(list) {
  const t = JSON.stringify(list);
  own.writeString(waitFile, t);
  if (own.readString(waitFile) !== t) { throw new Error("The phone did not keep the payment."); }
}
// Adds lines to a file without ever replacing a file that cannot be read.
function addLines(name, lines) {
  const f = own.joinPath(folder, name);
  let old = "";
  if (own.fileExists(f)) {
    const t = own.readString(f);
    if (typeof t !== "string") { return false; }
    old = t;
  } else if (own.fileExists(own.joinPath(folder, "." + name + ".icloud"))) { return false; }
  const have = old.split(/\r?\n/);
  const add = lines.filter((x) => have.indexOf(x) < 0);
  if (!add.length) { return true; }
  own.writeString(f, old + (old && !old.endsWith("\n") ? "\n" : "") + add.join("\n"));
  const now = own.readString(f);
  return typeof now === "string" && add.every((x) => now.indexOf(x) >= 0);
}
function readJson(f, other) {
  try { const v = own.fileExists(f) ? JSON.parse(own.readString(f)) : null; return v || other; } catch (e) { return other; }
}
// Safety net: each payment is written into payments.txt a second time, a few minutes later, in case an upload emptied the
// file at the same moment. AEKSION keeps each payment once, so the second copy changes nothing.
function again() {
  const now = Date.now(), all = readJson(sentFile, []), l = Array.isArray(all) ? all : [];
  const due = l.filter((x) => now - x.t > 180000);
  if (!due.length) { return; }
  if (addLines("payments.txt", due.map((x) => x.l))) { own.writeString(sentFile, JSON.stringify(l.filter((x) => now - x.t <= 180000))); }
}
// Moves waiting payments into payments.txt. Around :30 the hourly upload empties that file, so it waits a little.
function flush() {
  if (!folder) { return false; }
  const list = waiting();
  const d = new Date(), s = d.getMinutes() * 60 + d.getSeconds();
  if (s >= 1795 && s < 1860) { return false; }
  try { again(); } catch (e) { }
  if (!list.length) { return true; }
  try {
    if (!addLines("payments.txt", list)) { return false; }
  } catch (e) { return false; }
  try { addLines("log.txt", list); } catch (e) { }
  try {
    const l = readJson(sentFile, []);
    own.writeString(sentFile, JSON.stringify((Array.isArray(l) ? l : []).concat(list.map((x) => ({ l: x, t: Date.now() })))));
  } catch (e) { }
  setWaiting([]);
  return true;
}
// ---- Quick words. The card counts what you type, for PKR and AED on their own, only on this phone.
// AEKSION also sends the things you write yourself in your expenses. Both lists become one.
// A word shows after 2 uses and leaves when it was not used for 30 days. An old use counts less: half after 30 days.
function learn(line) {
  const p = line.split(" | "), cur = (p[3] || "").replace("Cash ", ""), word = (p[2] || "").trim(), key = word.toLowerCase();
  if (!/^[A-Z]{3}$/.test(cur) || !word || word.length > 24 || key === "cash") { return; }
  const all = readJson(wordFile, {}), mine = all[cur] || {}, now = Date.now(), old = Object.prototype.hasOwnProperty.call(mine, key) ? mine[key] : { n: 0, s: 0, t: now };
  mine[key] = { w: word, n: old.n + 1, s: fade(old, now) + 1, t: now };
  const names = Object.keys(mine).sort((a, b) => fade(mine[b], now) - fade(mine[a], now)).slice(0, 80);
  if (names.indexOf(key) < 0) { names.push(key); }
  all[cur] = {}; names.forEach((k) => { all[cur][k] = mine[k]; });
  own.writeString(wordFile, JSON.stringify(all));
}
function fade(x, now) { return (Number(x.s) || 0) * Math.pow(0.5, Math.max(0, now - x.t) / 2592000000); }
function topWords() {
  const out = { PKR: [], AED: [] }, on = tripNow();
  if (on) { out[on.c] = []; }
  try {
    const all = readJson(wordFile, {}), now = Date.now();
    Object.keys(out).forEach((cur) => {
      const score = new Map();
      const add = (w, s) => { const k = w.toLowerCase(), o = score.get(k); if (!o || s > o.s) { score.set(k, { w: o ? o.w : w, s: s }); } };
      ((link.words || {})[cur] || []).forEach((x) => add(x[0], x[1]));
      Object.values(all[cur] || {}).forEach((x) => { if (x && x.w && x.n >= 2 && now - x.t < 2592000000) { add(String(x.w), fade(x, now)); } });
      out[cur] = Array.from(score.values()).sort((a, b) => b.s - a.s).slice(0, 8).map((x) => x.w);
    });
  } catch (e) { }
  return out;
}
function keep(line) {
  if (!line || seen[line]) { return; }
  setWaiting(waiting().concat([line]));
  seen[line] = true;
  try { learn(line); } catch (e) { } // never in the way of a payment
  flush();
}

// ---- AEKSION's answer: on or off, Pakistan or the UAE. The last one is kept for when there is no internet.
let link = readJson(linkFile, {});
const q = (typeof args !== "undefined" && args.queryParameters) || {};
let joined = false;
if (/^[0-9a-f]{48}$/.test(q.key || "")) {
  const name = String(q.name || "").slice(0, 28);
  joined = link.key !== q.key;
  link = { key: q.key, name: name, on: joined ? true : link.on, pk: joined ? undefined : link.pk, words: joined ? undefined : link.words, trips: joined ? undefined : link.trips };
  try { own.writeString(linkFile, JSON.stringify(link)); } catch (e) { }
}
function state() { return { on: link.on !== false, pk: link.pk, name: link.name || "", trip: tripNow(), words: topWords() }; }
// The trip you are on today. The card keeps the dates, so a planned trip starts by itself, also without internet.
function tripNow() {
  const d = new Date(), t = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const l = (Array.isArray(link.trips) ? link.trips : []).filter((x) => x.s <= t && (!x.e || x.e >= t));
  return l.length ? { n: l[l.length - 1].n, c: l[l.length - 1].c } : null;
}
async function ask() {
  if (!link.key) { return false; }
  const r = new Request(askUrl);
  r.method = "POST"; r.timeoutInterval = 6;
  r.headers = { "apikey": askKey, "Content-Type": "application/json" };
  r.body = JSON.stringify({ p_key: link.key });
  const a = await r.loadJSON();
  if (!a || typeof a.on !== "boolean" || typeof a.pk !== "boolean") { return false; }
  link.on = a.on; link.pk = a.pk;
  link.trips = (Array.isArray(a.trips) ? a.trips : []).filter((x) => x && typeof x.n === "string" && x.n.trim() && /^[A-Z]{3}$/.test(x.c) && !/^(PKR|AED)$/.test(x.c) && /^\d{4}-\d\d-\d\d$/.test(x.s)).slice(0, 5).map((x) => ({ n: x.n.trim().slice(0, 24), c: x.c, s: x.s, e: /^\d{4}-\d\d-\d\d$/.test(x.e || "") ? x.e : null }));
  if (a.words && typeof a.words === "object") {
    link.words = {};
    ["PKR", "AED"].forEach((c) => {
      link.words[c] = (Array.isArray(a.words[c]) ? a.words[c] : []).filter((x) => Array.isArray(x) && typeof x[0] === "string" && x[0].trim() && x[0].length <= 24 && isFinite(x[1])).slice(0, 8).map((x) => [x[0].trim(), Number(x[1])]);
    });
  }
  own.writeString(linkFile, JSON.stringify(link));
  return true;
}

folder = findFolder();
if (!folder) {
  await tell("One step first", "In Scriptable, open Settings, then File Bookmarks. Add a bookmark and pick the Shortcuts folder in iCloud Drive. Name it Shortcuts. Then open AEKSION Cash again.");
} else {
  if (!own.fileExists(readyFile)) {
    Pasteboard.copy(URLScheme.forRunningScript());
    own.writeString(readyFile, "1");
    await tell("Folder found", "The card can now save by itself. The link for your shortcut is copied. Paste it into Open URLs in the AEKSION Cash shortcut.");
  }
  try {
    const f = own.joinPath(folder, "payments.txt");
    if (own.fileExists(f) || own.fileExists(own.joinPath(folder, ".payments.txt.icloud"))) {
      FileManager.iCloud().downloadFileFromiCloud(f).then(() => flush()).catch(() => { });
    }
  } catch (e) { }
  try { flush(); } catch (e) { }
  const view = new WebView();
  let bad = "";
  if (joined) {
    let ok = false;
    try { ok = await ask(); } catch (e) { }
    await tell(ok ? "Connected" : "Almost connected", ok ? "The card now follows AEKSION." : "The card is saved but could not reach AEKSION yet. It will try again each time you open it.");
  }
  const tellPage = () => {
    ask().then((ok) => ok && view.evaluateJavaScript("window.aekMode(" + JSON.stringify(state()) + ")", false)).catch(() => { });
  };
  view.shouldAllowRequest = (request) => {
    const url = String(request.url || "");
    if (url.indexOf("aeksion-cash://check") === 0) { tellPage(); return false; }
    if (url.indexOf(tag) !== 0) { return true; }
    let answer = "window.aekOk()";
    try { keep(decodeURIComponent(url.slice(tag.length))); answer = "window.aekWords(" + JSON.stringify(topWords()) + ");" + answer; }
    catch (e) { answer = "window.aekBad(" + JSON.stringify("Please try again. " + String(e.message || e)) + ")"; }
    Promise.resolve().then(() => view.evaluateJavaScript(answer, false)).catch(() => { });
    return false;
  };
  const timer = new Timer();
  timer.timeInterval = 20000; timer.repeats = true;
  timer.schedule(() => { try { flush(); } catch (e) { } });
  try {
    await view.loadHTML(page.replace("__STATE__", () => JSON.stringify(state()).replace(/</g, "\\u003c")));
    tellPage();
    await view.present(true);
    // Anything the card could not hand over while it was open is saved now.
    const rest = JSON.parse((await view.evaluateJavaScript("JSON.stringify(window.aekLines || [])", false)) || "[]");
    const late = rest.filter((x) => !seen[x]);
    late.forEach(keep);
    if (late.length) { await tell("Saved", late.length === 1 ? "Your cash payment is saved." : late.length + " cash payments are saved."); }
  } catch (e) { bad = String(e.message || e); }
  timer.invalidate();
  try { flush(); } catch (e) { }
  if (bad) { await tell("Cash card problem", bad); }
}
Script.setShortcutOutput("");
Script.complete();
