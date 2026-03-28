st.title("Students Marks ")

name=st.text_input("Enter your name : ")
rollno=st.slider("Your roll no : ",1,20)
marks=st.number_input("Enter your marks : ",1,20)

if st.button("Click if above requirments are satisfied") and marks>15:
    st.success(f"Congrats {name},you are qualified for this test")
else:
    st.write("sorry you are not qualified")