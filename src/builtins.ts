// Names of CFML's built-in functions, member functions and types, as found in
// both Adobe ColdFusion and Lucee. Names only, so completion can offer them.

export const builtinFunctions = (
  // Arrays
  "arrayAppend arrayAvg arrayClear arrayContains arrayContainsNoCase arrayDelete arrayDeleteAt " +
  "arrayDeleteNoCase arrayEach arrayEvery arrayFilter arrayFind arrayFindAll arrayFindAllNoCase " +
  "arrayFindNoCase arrayFirst arrayIndexExists arrayInsertAt arrayIsDefined arrayIsEmpty arrayLast " +
  "arrayLen arrayMap arrayMax arrayMedian arrayMerge arrayMid arrayMin arrayNew arrayPop arrayPrepend " +
  "arrayPush arrayReduce arrayReduceRight arrayResize arrayReverse arraySet arrayShift arraySlice " +
  "arraySome arraySort arraySplice arraySum arraySwap arrayToList arrayToStruct arrayUnshift " +
  // Structs
  "structAppend structClear structCopy structCount structDelete structEach structEvery structFilter " +
  "structFind structFindKey structFindValue structGet structInsert structIsEmpty structKeyArray " +
  "structKeyExists structKeyList structMap structNew structReduce structSome structSort structToSorted " +
  "structUpdate structValueArray " +
  // Lists
  "listAppend listAvg listChangeDelims listCompact listContains listContainsNoCase listDeleteAt " +
  "listEach listFilter listFind listFindNoCase listFirst listGetAt listInsertAt listItemTrim listLast " +
  "listLen listMap listPrepend listQualify listReduce listRemoveDuplicates listRest listSetAt " +
  "listSort listToArray listValueCount listValueCountNoCase " +
  // Strings
  "asc ascii chr compare compareNoCase find findNoCase findOneOf formatBaseN insert jsStringFormat " +
  "lCase left len lJustify lTrim mid reEscape reFind reFindNoCase reMatch reMatchNoCase removeChars " +
  "repeatString replace replaceList replaceNoCase reReplace reReplaceNoCase reverse right rJustify " +
  "rTrim spanExcluding spanIncluding stringEach stringEvery stringFilter stringMap stringReduce " +
  "stringSome stringSort toString trim uCase uCFirst val wrap " +
  "htmlEditFormat htmlCodeFormat encodeForHTML encodeForURL urlEncodedFormat urlDecode " +
  "toBase64 toBinary charsetDecode charsetEncode hash " +
  // Numbers and maths
  "abs aCos aSin atn bitAnd bitNot bitOr bitShln bitShrn bitXor ceiling cos decimalFormat " +
  "decrementValue dollarFormat exp fix floor formatNumber incrementValue inputBaseN int log log10 " +
  "max min numberFormat pi precisionEvaluate rand randomize randRange round sgn sin sqr sqrt tan " +
  // Dates
  "createDate createDateTime createODBCDate createODBCDateTime createTime createTimeSpan dateAdd " +
  "dateCompare dateConvert dateDiff dateFormat datePart dateTimeFormat day dayOfWeek dayOfWeekAsString " +
  "dayOfYear daysInMonth daysInYear firstDayOfMonth getTickCount hour isLeapYear minute month " +
  "monthAsString now parseDateTime quarter second timeFormat week year " +
  // Decisions
  "isArray isBinary isBoolean isClosure isCustomFunction isDate isDefined isEmpty isInstanceOf " +
  "isJSON isNull isNumeric isNumericDate isObject isQuery isSimpleValue isStruct isValid isXML " +
  // Queries
  "queryAddColumn queryAddRow queryColumnArray queryColumnCount queryColumnExists queryColumnList " +
  "queryDeleteRow queryEach queryExecute queryFilter queryGetRow queryMap queryNew queryRecordCount " +
  "queryReduce querySetCell querySort " +
  // Other
  "abort createObject createUUID deserializeJSON duplicate echo evaluate fileExists fileRead " +
  "fileWrite getComponentMetadata getMetadata invoke javaCast location now nullValue serializeJSON " +
  "sleep throw writeDump writeLog writeOutput"
).split(" ");

// Member functions offered after a dot, as in `name.len()` or `items.each()`.
export const memberFunctions = (
  // Strings
  "asc compare compareNoCase find findNoCase findOneOf insert lCase left len listAppend " +
  "listContains listDeleteAt listFind listFindNoCase listFirst listGetAt listLast listLen listPrepend " +
  "listRest listSetAt listSort listToArray lTrim mid reFind reFindNoCase reMatch reMatchNoCase " +
  "removeChars repeatString replace replaceNoCase reReplace reReplaceNoCase reverse right rTrim " +
  "split spanExcluding spanIncluding toString trim uCase ucFirst val " +
  "each every filter map reduce some sort " +
  // Arrays
  "append avg clear contains containsNoCase delete deleteAt deleteNoCase findAll findAllNoCase first " +
  "indexExists insertAt isDefined isEmpty last max median merge min pop prepend push reduceRight " +
  "resize set shift slice splice sum swap toList unshift " +
  // Structs
  "copy count findKey findValue keyArray keyExists keyList update valueArray " +
  // Numbers and dates
  "abs ceiling floor formatNumber round add diff format part dateFormat timeFormat dateTimeFormat " +
  // Queries
  "addColumn addRow columnArray columnList getRow recordCount"
).split(" ");

export const types = (
  "any array binary boolean component date function guid numeric query string struct uuid " +
  "variableName void xml"
).split(" ");

export const scopes = (
  "application arguments cgi client cookie form local request server session this thread url variables"
).split(" ");

export const keywords = (
  "abstract and break case catch component continue contains default do else elseif eq eqv false " +
  "final finally for function ge gt gte if imp import in interface is le lt lte mod neq new not null " +
  "or package private property public remote required rethrow return static switch throw true try " +
  "var while xor"
).split(" ");
